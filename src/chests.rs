//! Twitch sometimes refuses the bonus chest (the button turns red and nothing is added), for one
//! account or for every account on the same internet. Clicking every refused chest again on each
//! visit earns nothing, so the app stops: an account refused a few times in a row (or all of
//! them, when different accounts are refused in a row) only tries one chest now and then. The
//! first one that works puts everything back to normal. Visits go on as usual meanwhile: they
//! still read the points and redeem the bonuses.

use std::collections::HashMap;
use std::time::{Duration, Instant};

/// Refusals in a row that pause the chests.
const REFUSALS: usize = 3;
/// How often one chest is tried while they are paused.
const TRY_EVERY: Duration = Duration::from_secs(30 * 60);
/// The test goes to another account each time, if one comes up for a visit within this long.
const OTHER_ACCOUNT: Duration = Duration::from_secs(5 * 60);

/// How a visit's chest went, as twitch-visit.js reports it.
#[derive(serde::Deserialize, Clone, Copy, Debug, PartialEq)]
#[serde(rename_all = "lowercase")]
pub enum Outcome {
    Claimed,
    Refused,
    /// The chest went away but the page doesn't tell whether it paid.
    Unsure,
    /// There was no chest.
    None,
}

/// What a result changed, for the log.
#[derive(Clone, Debug, PartialEq)]
pub enum Change {
    /// Paused for one account, or for every account (None).
    Paused(Option<u8>),
    Back(Option<u8>),
}

#[derive(Default)]
pub struct Chests {
    /// Refusals in a row per account.
    refused: HashMap<u8, usize>,
    /// The accounts of the last refusals in a row, of any account.
    row: Vec<u8>,
    /// Every account is paused.
    all: bool,
    /// Each paused account's last test (None = the test shared by every account).
    tried: HashMap<Option<u8>, (Instant, u8)>,
}

impl Chests {
    fn account_paused(&self, id: u8) -> bool {
        self.refused.get(&id).is_some_and(|n| *n >= REFUSALS)
    }

    /// Which test this account's chests wait for (None = not paused).
    fn gate(&self, id: u8) -> Option<Option<u8>> {
        if self.all {
            Some(None)
        } else {
            self.account_paused(id).then_some(Some(id))
        }
    }

    /// Whether this visit may claim its chest. While paused, a yes takes the test: the next one
    /// comes `TRY_EVERY` later.
    pub fn may_claim(&mut self, id: u8, now: Instant) -> bool {
        let Some(gate) = self.gate(id) else { return true };
        if let Some((at, last)) = self.tried.get(&gate) {
            let waited = now.duration_since(*at);
            let other_first = gate.is_none() && *last == id && waited < TRY_EVERY + OTHER_ACCOUNT;
            if waited < TRY_EVERY || other_first {
                return false;
            }
        }
        self.tried.insert(gate, (now, id));
        true
    }

    /// A visit that could claim its chest reported how it went.
    pub fn result(&mut self, id: u8, outcome: Outcome, now: Instant) -> Option<Change> {
        match outcome {
            Outcome::Unsure => None,
            Outcome::None => {
                // No chest there, so nothing was tested: the next visit may test.
                if let Some(gate) = self.gate(id) {
                    if self.tried.get(&gate).is_some_and(|(_, last)| *last == id) {
                        self.tried.remove(&gate);
                    }
                }
                None
            }
            Outcome::Claimed => {
                let (was_all, was_paused) = (self.all, self.account_paused(id));
                self.row.clear();
                if was_all {
                    *self = Chests::default();
                    return Some(Change::Back(None));
                }
                self.refused.remove(&id);
                self.tried.remove(&Some(id));
                was_paused.then_some(Change::Back(Some(id)))
            }
            Outcome::Refused => {
                let was_paused = self.account_paused(id);
                *self.refused.entry(id).or_default() += 1;
                self.row.push(id);
                if self.all {
                    return None;
                }
                let different = self.row.iter().any(|other| *other != self.row[0]);
                if self.row.len() >= REFUSALS && different {
                    self.all = true;
                    self.tried.insert(None, (now, id));
                    return Some(Change::Paused(None));
                }
                if !was_paused && self.account_paused(id) {
                    self.tried.insert(Some(id), (now, id));
                    return Some(Change::Paused(Some(id)));
                }
                None
            }
        }
    }

    /// The paused accounts among these, for the pages that warn about it.
    pub fn paused(&self, ids: impl Iterator<Item = u8>) -> Vec<u8> {
        ids.filter(|id| self.gate(*id).is_some()).collect()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const MIN: Duration = Duration::from_secs(60);

    #[test]
    fn refusals_of_different_accounts_pause_everyone_and_one_claim_brings_all_back() {
        let (mut c, t) = (Chests::default(), Instant::now());
        assert_eq!(c.result(1, Outcome::Refused, t), None);
        assert_eq!(c.result(2, Outcome::Refused, t), None);
        assert_eq!(c.result(1, Outcome::Refused, t), Some(Change::Paused(None)));
        assert_eq!(c.paused([1, 2, 3, 4].into_iter()), vec![1, 2, 3, 4]);
        // Nobody clicks for half an hour.
        assert!(!c.may_claim(3, t + MIN * 29));
        // Then a single test, of another account than the last one refused.
        assert!(!c.may_claim(1, t + MIN * 31));
        assert!(c.may_claim(3, t + MIN * 31));
        assert!(!c.may_claim(4, t + MIN * 32));
        assert_eq!(c.result(3, Outcome::Refused, t + MIN * 32), None);
        // The same account again only if no other came up.
        assert!(!c.may_claim(3, t + MIN * 62));
        assert!(c.may_claim(3, t + MIN * 67));
        assert_eq!(c.result(3, Outcome::Claimed, t + MIN * 67), Some(Change::Back(None)));
        assert!(c.paused([1, 2, 3, 4].into_iter()).is_empty());
        assert!(c.may_claim(1, t + MIN * 67) && c.may_claim(2, t + MIN * 67));
    }

    #[test]
    fn one_account_alone_pauses_only_itself() {
        let (mut c, t) = (Chests::default(), Instant::now());
        c.result(2, Outcome::Refused, t);
        c.result(1, Outcome::Claimed, t);
        c.result(2, Outcome::Refused, t);
        c.result(1, Outcome::Claimed, t);
        assert_eq!(c.result(2, Outcome::Refused, t), Some(Change::Paused(Some(2))));
        assert_eq!(c.paused([1, 2].into_iter()), vec![2]);
        assert!(c.may_claim(1, t));
        assert!(!c.may_claim(2, t + MIN * 29));
        assert!(c.may_claim(2, t + MIN * 30));
        assert_eq!(c.result(2, Outcome::Claimed, t + MIN * 30), Some(Change::Back(Some(2))));
        assert!(c.may_claim(2, t + MIN * 31));
    }

    #[test]
    fn a_test_visit_without_a_chest_leaves_the_test_to_the_next_visit() {
        let (mut c, t) = (Chests::default(), Instant::now());
        for id in [1, 2, 3] {
            c.result(id, Outcome::Refused, t);
        }
        assert!(c.may_claim(1, t + MIN * 31));
        assert_eq!(c.result(1, Outcome::None, t + MIN * 31), None);
        assert!(c.may_claim(2, t + MIN * 32));
        // An unclear answer neither pauses nor brings back.
        assert_eq!(c.result(2, Outcome::Unsure, t + MIN * 32), None);
        assert_eq!(c.paused([1].into_iter()), vec![1]);
        assert!(!c.may_claim(1, t + MIN * 33));
    }

    #[test]
    fn a_claim_between_refusals_starts_the_count_over() {
        let (mut c, t) = (Chests::default(), Instant::now());
        c.result(1, Outcome::Refused, t);
        c.result(2, Outcome::Refused, t);
        c.result(3, Outcome::Claimed, t);
        assert_eq!(c.result(4, Outcome::Refused, t), None);
        assert!(c.paused(1..=4).is_empty());
    }
}
