//! Pure layout math: one slot on screen at a time. The shown slot fills the whole area; the
//! others get no tile, so they are hidden (and keep running).

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Rect {
    pub x: f64,
    pub y: f64,
    pub w: f64,
    pub h: f64,
}

#[derive(Clone, Debug, PartialEq)]
pub struct Layout {
    pub tiles: Vec<(u8, Rect)>,
}

/// `ids` in display order; `focus` = the slot on screen (the first one when it's missing).
/// Slots left out of `tiles` are not shown.
pub fn compute(area: Rect, ids: &[u8], focus: Option<u8>) -> Layout {
    let shown = focus.filter(|f| ids.contains(f)).or_else(|| ids.first().copied());
    Layout { tiles: shown.map(|id| (id, area)).into_iter().collect() }
}

#[cfg(test)]
mod tests {
    use super::*;

    const AREA: Rect = Rect { x: 0.0, y: 40.0, w: 1006.0, h: 606.0 };

    #[test]
    fn single_slot_fills_area() {
        assert_eq!(compute(AREA, &[1], None).tiles, vec![(1, AREA)]);
    }

    #[test]
    fn focus_shows_only_that_slot() {
        assert_eq!(compute(AREA, &[1, 2, 3, 4], Some(2)).tiles, vec![(2, AREA)]);
    }

    #[test]
    fn focus_on_a_missing_slot_shows_the_first() {
        assert_eq!(compute(AREA, &[1, 2], Some(4)).tiles, vec![(1, AREA)]);
        assert_eq!(compute(AREA, &[3, 4], None).tiles, vec![(3, AREA)]);
    }

    #[test]
    fn no_slots_no_tiles() {
        assert!(compute(AREA, &[], None).tiles.is_empty());
    }
}
