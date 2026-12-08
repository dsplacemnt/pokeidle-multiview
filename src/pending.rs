//! Redeems the game hasn't counted yet. A redeem on Twitch or Kick reaches the game late (Kick's
//! took from 8 to 30 minutes on 2026-12-08, several accounts at once), and the hour only starts
//! when the game counts it. Until then each redeem is kept here: goals mode adds its hours to the
//! bonus times, so it doesn't buy the same goal again, and one the game still hasn't counted
//! after `LIMIT` is told to the player (the points were spent and no bonus came).

use crate::config::Bonus;
use crate::BonusEnds;

/// How long a redeem may take to reach the game before it counts as lost.
pub const LIMIT_MS: i64 = 45 * 60_000;

const HOUR_MS: i64 = 3_600_000;

#[derive(Clone, Debug, PartialEq)]
pub struct Redeem {
    /// When it was redeemed (ms since 1970, PC clock).
    pub at: i64,
    pub bonus: Bonus,
    pub hours: i64,
    /// For the warning: "Kick biscoitao: 200 Bônus +15% XP PokeIdle".
    pub what: String,
}

/// The bonus and hours a page's "redeemed …" report bought: "redeemed 200 Bônus +15% XP PokeIdle"
/// (Kick), "chest claimed, redeemed Bônus de +15% Capture Boost (500)" (Twitch); "(3h)" in the
/// reward's name = 3 hours, none = 1. None when the report isn't a redeem of a known bonus.
pub fn parse(message: &str) -> Option<(Bonus, i64, String)> {
    let (_, reward) = message.split_once("redeemed ")?;
    let lower = reward.to_lowercase();
    let bonus = if lower.contains("xp pokeidle") {
        Bonus::Xp
    } else if lower.contains("capture boost") {
        Bonus::Capture
    } else if lower.contains("secret lure") {
        Bonus::Lure
    } else {
        return None;
    };
    let hours = reward
        .split('(')
        .filter_map(|part| part.strip_suffix(')').or_else(|| part.split_once(')').map(|(inside, _)| inside)))
        .filter_map(|inside| inside.trim().strip_suffix('h')?.trim().parse::<i64>().ok())
        .find(|&h| h > 0)
        .unwrap_or(1);
    Some((bonus, hours, reward.trim().to_string()))
}

fn end_of(ends: &BonusEnds, bonus: Bonus) -> i64 {
    match bonus {
        Bonus::Xp => ends.xp,
        Bonus::Capture => ends.capture,
        Bonus::Lure => ends.lure,
    }
}

fn end_mut(ends: &mut BonusEnds, bonus: Bonus) -> &mut i64 {
    match bonus {
        Bonus::Xp => &mut ends.xp,
        Bonus::Capture => &mut ends.capture,
        Bonus::Lure => &mut ends.lure,
    }
}

/// The game's times with the redeems it hasn't counted yet added, the way the game adds them
/// (after what's left, or from now when nothing is running).
pub fn with_pending(ends: BonusEnds, pending: &[Redeem], now: i64) -> BonusEnds {
    let mut out = ends;
    for redeem in pending {
        let end = end_mut(&mut out, redeem.bonus);
        *end = (*end).max(now) + redeem.hours * HOUR_MS;
    }
    out
}

/// The game reported new times (`before` → `after`, at `now`): takes the redeems they account
/// for off `pending`, oldest first (the game counts them in order), and returns them.
pub fn credit(pending: &mut Vec<Redeem>, before: BonusEnds, after: BonusEnds, now: i64) -> Vec<Redeem> {
    let mut counted = Vec::new();
    for bonus in [Bonus::Xp, Bonus::Capture, Bonus::Lure] {
        let (old, new) = (end_of(&before, bonus), end_of(&after, bonus));
        if new <= old {
            continue;
        }
        // The hours the game added, give or take a few minutes of delay in its report.
        let mut added = new - old.max(now) + 10 * 60_000;
        let mut i = 0;
        while i < pending.len() {
            let redeem = &pending[i];
            if redeem.bonus == bonus && redeem.hours * HOUR_MS <= added {
                added -= redeem.hours * HOUR_MS;
                counted.push(pending.remove(i));
            } else {
                i += 1;
            }
        }
    }
    counted
}

/// Takes off `pending` the redeems older than `LIMIT_MS` at `now` and returns them: the game
/// never counted them.
pub fn expired(pending: &mut Vec<Redeem>, now: i64) -> Vec<Redeem> {
    let (old, keep): (Vec<Redeem>, Vec<Redeem>) = pending.drain(..).partition(|r| now - r.at >= LIMIT_MS);
    *pending = keep;
    old
}

#[cfg(test)]
mod tests {
    use super::*;

    const MIN: i64 = 60_000;

    fn redeem(at: i64, bonus: Bonus, hours: i64) -> Redeem {
        Redeem { at, bonus, hours, what: String::new() }
    }

    #[test]
    fn reads_what_a_report_bought() {
        let (bonus, hours, what) = parse("redeemed 200 Bônus +15% XP PokeIdle").unwrap();
        assert_eq!((bonus, hours, what.as_str()), (Bonus::Xp, 1, "200 Bônus +15% XP PokeIdle"));
        assert_eq!(parse("redeemed 600 Bônus +15% XP PokeIdle (3h)").map(|p| p.1), Some(3));
        let twitch = parse("chest clicked, redeemed Bônus +15% XP PokeIdle (5h) (1500)").unwrap();
        assert_eq!((twitch.0, twitch.1), (Bonus::Xp, 5));
        let capture = parse("chest claimed, redeemed Bônus de +15% Capture Boost (500)").unwrap();
        assert_eq!((capture.0, capture.1), (Bonus::Capture, 1));
        assert_eq!(parse("redeemed 900 Bônus de +15% Secret Lure (10h)").map(|p| (p.0, p.1)), Some((Bonus::Lure, 10)));
        assert!(parse("no redeem button for 200 Bônus +15% XP PokeIdle").is_none());
        assert!(parse("redeemed 50 Hydrate!").is_none());
    }

    #[test]
    fn pending_hours_count_in_the_times() {
        let now = 1_000 * MIN;
        let ends = BonusEnds { xp: now + 30 * MIN, capture: 0, lure: 0 };
        let pending = [redeem(now, Bonus::Xp, 1), redeem(now, Bonus::Capture, 3)];
        let seen = with_pending(ends, &pending, now);
        assert_eq!(seen.xp, now + 90 * MIN);
        assert_eq!(seen.capture, now + 180 * MIN);
        assert_eq!(seen.lure, 0);
    }

    #[test]
    fn the_games_new_time_takes_the_redeems_it_counted() {
        // 2026-12-08: redeemed at 14:55, counted at 15:03 with nothing running → ends 16:03.
        let at = 1_000 * MIN;
        let now = at + 8 * MIN;
        let mut pending = vec![redeem(at, Bonus::Xp, 1)];
        let before = BonusEnds { xp: at - 40 * MIN, capture: 0, lure: 0 };
        let after = BonusEnds { xp: now + 60 * MIN, capture: 0, lure: 0 };
        assert_eq!(credit(&mut pending, before, after, now).len(), 1);
        assert!(pending.is_empty());

        // Two counted at once, one still waiting; a Capture redeem isn't touched by XP time.
        let mut pending = vec![redeem(at, Bonus::Xp, 1), redeem(at, Bonus::Xp, 3), redeem(at, Bonus::Xp, 1), redeem(at, Bonus::Capture, 1)];
        let before = BonusEnds { xp: now + 20 * MIN, capture: 0, lure: 0 };
        let after = BonusEnds { xp: now + 20 * MIN + 4 * 60 * MIN, capture: 0, lure: 0 };
        assert_eq!(credit(&mut pending, before, after, now).len(), 2);
        assert_eq!(pending, vec![redeem(at, Bonus::Xp, 1), redeem(at, Bonus::Capture, 1)]);
    }

    #[test]
    fn a_redeem_never_counted_expires() {
        let at = 1_000 * MIN;
        let mut pending = vec![redeem(at, Bonus::Xp, 1), redeem(at + 30 * MIN, Bonus::Xp, 1)];
        assert!(expired(&mut pending, at + 44 * MIN).is_empty());
        let lost = expired(&mut pending, at + 45 * MIN);
        assert_eq!(lost, vec![redeem(at, Bonus::Xp, 1)]);
        assert_eq!(pending.len(), 1);
    }
}
