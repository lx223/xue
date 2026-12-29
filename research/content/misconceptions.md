# Misconception registry (maths)

**This file is the registry**, with one more file per other subject (`misconceptions-EN.md`, `-SC`, `-CO`). `npm run content:check` reads them together: every misconception id a pack uses must be listed in one of them, and an id may be listed only once across all of them, with one meaning. Reuse an id only when its meaning matches; if a pack's error is different (even the mirror image, e.g. tens added to the ones vs ones added to the tens), give it a new id. Format the checker reads: any Markdown table row whose first cell is a `backticked_id`; the cell under the column headed "meaning" is its meaning. Other columns are notes.

Year coordinators add new ids under a `## <YEAR>` section at the end (table `| id | meaning |`), merging only within their own section. Ids are lower_snake_case.

The first table was generated from the Year 2 packs on 2026-11-28 (`src/content/packs/MA/Y2`, `src/content/packs/npv2`); its "packs" and "used in" columns are a snapshot. 68 ids were used in 2 or more packs: the shared core.

| id | packs | meaning (first pack's description) | used in |
|---|---:|---|---|
| `off_by_one` | 44 | Counts one object twice or misses one when joining (says 8 + 5 = 12 by saying '8' on the first new object) | AS.1.k1, AS.1.k10, AS.1.k2, AS.1.k3, AS.1.k4, AS.1.k5, AS.1.k6, AS.1.k8 … |
| `added` | 40 | Adds in a take-away or a 'how many more' story, often because the word 'more' appears (15 and 9, how many more → 24) | AS.1.k12, AS.1.k13, AS.1.k14, AS.1.k15, AS.1.k16, AS.1.k6, AS.1.k7, AS.1.k8 … |
| `subtracted` | 25 | Finds the difference between the groups instead of the total (8 and 5 → 3) | AS.1.k1, AS.1.k11, AS.1.k13, AS.1.k14, AS.1.k16, AS.1.k2, AS.1.k3, AS.1.k4 … |
| `picked_smaller` | 12 | Picks the smaller fraction when asked for the larger (same-size parts) | EXT.1.k4, GS.1.k2, GS.2.k2, M.2.k1, M.2.k3, M.3.k1, M.3.k4, NPV.4.k1 … |
| `swap_tens_ones` | 9 | Writes the digits the wrong way round (4 tens and 7 ones → 74) | NPV.2.k1, NPV.2.k2, NPV.3.k1, NPV.3.k2, NPV.3.k3, NPV.3.k5, NPV.5.k1, NPV.5.k2 … |
| `category_mixup` | 8 | Has the right numbers but puts them against the wrong categories (copies 4, 2, 5 in table order into rows listed Fish, Cat, Dog) | S.1.k1, S.1.k2, S.1.k3, S.1.k4, S.1.k5, S.1.k6, S.2.k1, S.2.k2 |
| `other_part` | 8 | Names the other part: the unshaded, not-chosen or left-over fraction instead of the one asked (says 3/4 when 1 of 4 equal parts is shaded) | EXT.1.k1, EXT.1.k2, EXT.1.k3, F.1.k2, F.1.k3, F.1.k4, F.1.k6, F.2.k1 |
| `reversed` | 8 | Counts from the wrong end of the line (puts 1/4 of the way along at the 3/4 mark) | F.1.k5, GP.2.k2, M.2.k2, M.2.k3, M.8.k1, NPV.4.k4, NPV.5.k4, S.2.k3 |
| `smaller_from_larger` | 8 | Takes the smaller ones digit from the larger, whichever number it belongs to (14 - 6: does 6 - 4 = 2 and answers 12) | AS.1.k10, AS.2.k6, AS.2.k7, AS.3a.k6, AS.3c.k4, M.1.k9, M.5.k2, M.5.k3 |
| `equal_means_answer` | 7 | Reads = as 'the answer comes next': calls 9 = 4 + 5 false, or accepts 4 + 5 = 10 because the answer is at the end | AS.2.k8, AS.4.k1, AS.5.k5, EXT.1.k4, M.2.k4, NPV.4.k1, NPV.4.k3 |
| `fraction_upside_down` | 7 | Swaps the top and bottom numbers (writes 4/3 for 3 out of 4 equal parts) | EXT.1.k1, EXT.1.k2, EXT.1.k3, F.1.k2, F.1.k4, F.1.k6, F.2.k1 |
| `picked_greater` | 7 | Picks the larger fraction when asked for the smaller (same-size parts) | EXT.1.k4, GS.1.k2, M.2.k1, M.5.k1, NPV.4.k2, NPV.6.k1, S.2.k1 |
| `commutes_subtraction` | 6 | Writes the smaller number first in a subtraction, as if order doesn't matter (3 - 10 = 7) | AS.1.k7, AS.2.k8, AS.4.k3, AS.5.k1, AS.5.k3, S.3.k2 |
| `multiplied` | 6 | Multiplies when the question divides (20 ÷ 2 → 40) | MD.1.k4, MD.1.k5, MD.2.k3, MD.2.k4, MD.2.k5, MD.4.k7 |
| `scale_by_ones` | 6 | Counts each unlabelled mark as 1 when the marks go up in 2s, 5s or 10s (reads 14 as 12 on a scale marked in 2s) | M.1.k3, M.1.k5, M.1.k6, M.1.k8, NPV.3.k3, S.1.k6 |
| `shaded_over_unshaded` | 6 | Writes shaded parts over unshaded parts instead of over all the parts (calls 1 shaded of 4 equal parts 1/3) | EXT.1.k1, EXT.1.k2, EXT.1.k3, F.1.k2, F.1.k4, F.1.k6 |
| `wrong_step` | 6 | Steps by one or ten instead of a hundred (357 → 358 or 367) | EXT.2.k1, GP.1.k3, NPV.1.k1, NPV.1.k2, NPV.1.k3, NPV.1.k4 |
| `counted_coins_not_value` | 5 | Counts how many coins there are instead of what they are worth (says 4p for 20p, 20p, 5p, 2p) | M.3.k2, M.3.k3, M.3.k4, M.4.k1, M.5.k1 |
| `no_regroup` | 5 | Doesn't turn ten ones into a new ten (47 + 6 → 43 or 413) | AS.3a.k4, AS.3c.k2, AS.3c.k4, M.1.k9, M.5.k2 |
| `tens_as_ones` | 5 | Treats tens digits as ones and adds every digit (30 + 5 → 8; 42 + 36 → 15) | AS.3a.k1, AS.3c.k1, AS.3c.k2, NPV.2.k1, NPV.2.k5 |
| `total_not_groups` | 5 | Gives the total instead of the number of groups, jumps or the amount in each (how many 5s in 20? → 20) | MD.1.k4, MD.2.k4, MD.4.k2, MD.4.k5, MD.4.k7 |
| `wrong_direction` | 5 | Continues the pattern the wrong way (840, 740 → 840) | EXT.2.k1, GP.2.k3, NPV.1.k1, NPV.1.k4, NPV.3.k4 |
| `gave_divisor` | 4 | Answers with the number of groups or group size given in the question (share 10 between 2 → 2) | MD.2.k4, MD.2.k5, MD.4.k5, MD.4.k7 |
| `groups_not_total` | 4 | Gives the number of groups or jumps instead of the total (3 groups of 2 → 3) | MD.1.k2, MD.4.k1, MD.4.k4, MD.4.k6 |
| `order_changes_total` | 4 | Thinks adding the same numbers in a different order changes the total | AS.3d.k3, AS.4.k1, AS.4.k2, MD.3.k1 |
| `sign_reversed` | 4 | Knows which is greater but points the sign the wrong way | M.2.k4, NPV.4.k1, NPV.4.k2, NPV.4.k3 |
| `tens_counted_as_ones` | 4 | Counts each group of ten (stick, frame, bundle) or hundred as one (11 tens and 3 ones → 14) | NPV.1.k5, NPV.3.k1, NPV.3.k2, NPV.3.k3 |
| `unit_too_big` | 4 | Picks the big unit (m, kg, l) for something short, light or small (a crayon measured in m) | M.1.k3, M.1.k4, M.1.k5, M.1.k7 |
| `unit_too_small` | 4 | Picks the small unit (cm, g, ml) for something long, heavy or big (a bus measured in cm) | M.1.k3, M.1.k4, M.1.k5, M.1.k7 |
| `added_ones_to_tens` | 4 | Adds the one-digit number to the tens digit (43 + 5 → 93) | AS.1.k11, AS.3a.k2, AS.3a.k3, AS.3a.k4 |
| `commutes_division` | 3 | Writes the division with the numbers swapped (3 ÷ 12 instead of 12 ÷ 3) | MD.2.k3, MD.2.k5, MD.3.k1 |
| `copied_fact` | 3 | Writes the given fact again instead of its turnaround (asked for the turnaround of 6 + 8 = 14, writes 6 + 8 = 14) | AS.4.k2, AS.4.k3, AS.5.k3 |
| `copied_last` | 3 | Copies the shape or number just before the gap instead of using the repeating part (▲ ■ ● ▲ ■ ? → ■) | GP.1.k1, GP.1.k2, GP.1.k3 |
| `face_value` | 3 | Uses the one-digit fact but forgets the numbers are tens (30 + 40 answered 7; 80 − 30 answered 5) | AS.2.k9, NPV.2.k3, NPV.2.k4 |
| `gate_as_four` | 3 | Counts only the four upright sticks in a tally gate, so each gate is read as 4 (reads a gate and 3 as 7, not 8) | S.1.k3, S.1.k4, S.3.k1 |
| `half_quarter_confused` | 3 | Mixes up halves and quarters (calls one of 2 equal parts a quarter, or one of 4 equal parts a half) | F.1.k1, F.2.k2, M.7.k2 |
| `missed_a_number` | 3 | Adds only two of the three numbers (4 + 4 + 3 → 8) | AS.3d.k1, AS.3d.k2, AS.3d.k3 |
| `ones_first` | 3 | Compares the ones digits before the tens (thinks 29 > 45 because 9 > 5) | NPV.4.k2, NPV.4.k3, NPV.6.k1 |
| `polygon_names_mixed` | 3 | Mixes up the names of many-sided shapes (calls a 6-sided shape a pentagon or an octagon) instead of counting the sides | GS.1.k1, GS.1.k5, GS.4.k2 |
| `row_miscounted` | 3 | Checks only some rows, so accepts a chart where one row is one more than the data | S.1.k1, S.1.k3, S.1.k5 |
| `tens_only` | 3 | Works with the tens and forgets the ones of the second number (34 + 25 → 54; 68 − 25 → 48) | AS.3c.k1, AS.3c.k2, AS.3c.k3 |
| `whole_not_first` | 3 | Puts a part first and the whole at the end of a subtraction (writes 5 − 4 = 9 for the family 9, 4, 5) | AS.4.k3, AS.5.k1, AS.5.k3 |
| `add_digits` | 2 | Adds the tens and ones together instead of reading the number | NPV.2.k2, NPV.2.k4 |
| `added_tens_to_ones` | 1 | Adds a multiple of ten to the ones digit instead of the tens (34 + 20 → 36) | AS.3b.k2 |
| `bridge_whole_again` | 2 | After using part of a number to bridge back to 10, takes away the whole number again instead of what is left (14 - 6: 14 - 4 = 10, then 10 - 6 = 4) | AS.1.k10, AS.1.k5 |
| `concatenate` | 2 | Joins the numbers side by side (40 and 7 makes 407) | NPV.2.k4, NPV.2.k5 |
| `counted_other_group` | 2 | Counts the shapes that don't fit the rule instead of the ones that do | GS.4.k4, S.2.k3 |
| `cube_cuboid_confused` | 2 | Mixes up a cube and a cuboid (doesn't check that a cube's faces are all squares) | GS.2.k1, GS.4.k3 |
| `drop_zero` | 2 | Leaves out the zero (writes 4 for 40) | NPV.2.k2, NPV.2.k6 |
| `flat_name_for_solid` | 2 | Gives a solid the name of a flat shape (calls a sphere a circle or a cube a square) | GS.2.k1, GS.4.k3 |
| `gave_end_number` | 2 | When counting on to find a gap, gives the number landed on instead of the number of jumps (17 - 14: counts 15, 16, 17 and answers 17) | AS.1.k8, AS.1.k9 |
| `hour_minute_swap` | 2 | Reads the hands the wrong way round, taking the short hand for minutes and the long hand for hours (reads 4:15 as 3:20) | M.7.k1, M.7.k3 |
| `ignored_unit` | 2 | Compares the numbers and ignores £ and p (thinks 50p is more than £1 because 50 > 1) | M.3.k1, M.3.k4 |
| `key_ignored` | 2 | Ignores the key and treats each symbol as 1 (reads 4 symbols of 2 as 4, or draws 6 symbols for 6) | S.1.k2, S.2.k2 |
| `missed_row` | 2 | Leaves out a category when finding the total (adds only two of three rows) | S.3.k1, S.3.k2 |
| `orientation_matters` | 2 | Thinks turning a shape changes it (a square on its corner 'is a diamond') | GS.1.k1, GS.1.k3 |
| `outline_as_face` | 2 | Names the shape a solid's outline makes in a picture instead of a real flat face (says a cone has a triangle face, a sphere has a circle face, or a cylinder has rectangle faces) | GS.3.k1, GS.3.k2 |
| `past_to_swap` | 2 | Mixes up quarter past and quarter to (puts the minute hand on 9 for quarter past, or calls 3:45 quarter past 3) | M.7.k1, M.7.k2 |
| `quarter_to_hour` | 2 | Pairs 'quarter to' with the hour just gone: calls 4:45 'quarter to 4', or sets/writes quarter to 5 as 5:45 | M.7.k1, M.7.k2 |
| `read_one_value` | 2 | Answers a comparison question with one of the counts instead of the difference (says 9 for how many more cats than dogs) | S.3.k1, S.3.k2 |
| `shaded_the_denominator` | 2 | Shades as many parts as the bottom number (shades all 8 parts for 3/8) | EXT.1.k1, F.1.k3 |
| `some_sides_equal` | 2 | Counts a shape as 'all sides equal' when only some sides match (a rectangle's opposite sides) | GS.1.k3, GS.1.k5 |
| `square_rectangle_confused` | 2 | Mixes up squares and rectangles (calls a long rectangle a square, or picks a rectangle for a square) | GS.1.k1, GS.4.k2 |
| `teen_ty_confused` | 2 | Mixes up -teen and -ty numbers (hears seventy, writes 17; hears fourteen, writes 40) | NPV.5.k1, NPV.5.k2 |
| `time_as_decimal` | 2 | Treats an hour as 100 minutes (from 3:45 to 4:15 says 70 minutes) | M.6.k3, M.8.k2 |
| `unequal_parts` | 2 | Calls parts halves or quarters without checking they are equal (says a rectangle cut into 4 different-sized strips shows quarters) | F.1.k1, F.1.k3 |
| `unit_too_short` | 2 | Thinks the shapes just take turns, missing that the repeating part is longer (▲ ■ ■ ▲ ■ ? → ▲) | GP.1.k1, GP.1.k2 |
| `wrote_parts_separately` | 2 | Writes each part of the number name as its own numeral (sixty-two → 602) | NPV.5.k1, NPV.5.k2 |
| `added_one_not_double` | 1 | Reads 'double' as 'one more' (double 6 answered 7) | AS.2.k4 |
| `addend_as_count` | 1 | Uses the number being added as the number of groups (5 + 5 + 5 written as 5 × 5) | MD.4.k2 |
| `adjust_wrong_way` | 1 | Uses the nearby ten but then adjusts the wrong way (34 + 9 → 45; 52 − 9 → 41) | AS.3a.k7 |
| `all_corners_counted` | 1 | Counts every corner as a square corner, including slanted ones | GS.1.k3 |
| `am_pm_swap` | 1 | Mixes up a.m. and p.m. (says lunch at 1 a.m., or thinks small numbers are always a.m.) | M.6.k2 |
| `bigger_denominator_bigger` | 1 | Thinks a bigger bottom number means a bigger fraction (says 1/8 > 1/3 because 8 > 3) | EXT.1.k4 |
| `check_adds_whole` | 1 | Checks a take away by adding the whole instead of the part taken away (checks 13 − 8 = 5 with 5 + 13) | AS.5.k2 |
| `checked_one_property` | 1 | Uses only one clue (the number of faces) and picks a solid that fails another clue (a pyramid for 5 faces and 6 vertices) | GS.2.k3 |
| `chose_long_count` | 1 | Picks the counting strategy with many more steps (counts back 13 for 16 - 13, or counts on from 2 for 17 - 2) | AS.1.k9 |
| `closed_called_open` | 1 | Calls a closed outline open, often because it is curved or wonky | GS.1.k4 |
| `counted_all` | 1 | Counts every object instead of only one group (6 shapes, 2 circles, answers 6) | S.2.k3 |
| `counted_clock_numbers` | 1 | Counts the numbers on the clock face as right angles (says 12 to 3 is 3 right angles) | GP.2.k5 |
| `counted_groups_not_items` | 1 | Counts the groups instead of counting in the step (4 groups of 5 → 4, not 20) | NPV.1.k2 |
| `counted_items_not_groups` | 1 | Uses the total number of objects as the number of groups (4 groups of 3 → 12 × 3) | MD.2.k1 |
| `counted_parts_sides` | 1 | Adds the sides of the pieces to name the new shape (2 triangles make a 'hexagon' because 3 + 3 = 6) | GS.1.k7 |
| `counted_taken_away` | 1 | Gives the number taken away instead of the number left (12 take away 4 → 4) | AS.1.k6 |
| `counted_visible_only` | 1 | Counts only the faces they can see in the picture, missing the hidden ones | GS.2.k2 |
| `curve_counted_as_side` | 1 | Counts the curved edge of a circle as a side (says a circle has 1 side) | GS.1.k2 |
| `curved_surface_missed` | 1 | Says all the faces of a curved solid are flat (misses the curved surface) | GS.2.k3 |
| `day_is_12_hours` | 1 | Thinks a day has 12 hours because the clock face shows 12 | M.8.k2 |
| `denominator_as_count` | 1 | Gives the bottom number as the answer instead of sharing (says 1/4 of 8 = 4) | F.2.k1 |
| `different_units` | 1 | Compares counts made with different-sized units (thinks 8 cubes is longer than 4 big blocks because 8 > 4) | M.1.k1 |
| `digit_as_coins` | 1 | Uses the digit of the amount as the number of coins (swaps 20p for two 2p coins, or 50p for five 5p coins) | M.4.k2 |
| `digit_names` | 1 | Names each digit instead of using the tens word (68 → six-eight) | NPV.5.k2 |
| `directions_swapped` | 1 | Mixes up the two counts (goes 3 right and 2 up when told 2 right and 3 up) | GP.2.k3 |
| `divided` | 1 | Divides when the question multiplies (10 × 2 → 5) | MD.1.k5 |
| `doubled_not_halved` | 1 | Doubles when asked to halve (half of 14 answered 28) | AS.2.k4 |
| `earlier_later_confused` | 1 | Mixes up earlier and later (picks the later time when asked for the earlier one) | M.6.k1 |
| `ends_in_three` | 1 | Thinks numbers in the 3s count end in 3 (says 9, 13 or picks 23), copying the 5s and 10s pattern | NPV.1.k3 |
| `equal_fractions_differ` | 1 | Thinks 2/4 and 1/2 can't be the same because the numbers are different (often: 2/4 is more because 2 and 4 are bigger) | F.2.k2 |
| `equal_halves_not_mirror` | 1 | Thinks two halves of the same size make a line of symmetry, even when they are not mirror images (a slanted 4-sided shape) | GS.1.k6 |
| `exact_not_enough` | 1 | Thinks you need more than the price, so exactly the right money is 'not enough' | M.5.k1 |
| `flat_seen_as_solid` | 1 | Calls a flat 2-D shape solid | GS.4.k1 |
| `flip_turn_confused` | 1 | Mixes up a flip and a turn (calls a mirror image a turn, or a turned shape a flip) | GP.2.k4 |
| `forgot_adjust` | 1 | Adds or takes the nearby ten but forgets to adjust by 1 (34 + 9 → 44) | AS.3a.k7 |
| `four_sides_square_corners` | 1 | Thinks every 4-sided shape has square corners (picks a slanted 4-sided shape) | GS.1.k3 |
| `fourty_spelling` | 1 | Spells forty with a u (fourty), copying four | NPV.5.k3 |
| `gap_ignored` | 1 | Calls an outline with a gap closed, especially when the gap is small | GS.1.k4 |
| `gave_end_time` | 1 | Gives the finishing time instead of how long passed (from 2 o'clock to 5 o'clock says 5 hours) | M.6.k3 |
| `gave_larger_amount` | 1 | In a 'how many more' question, gives the larger amount instead of the difference (9 and 6 → 9) | AS.1.k12 |
| `gave_product` | 1 | Copies the answer of the fact into the gap (2 × ? = 16 → 16) | MD.1.k3 |
| `half_symbol_missed` | 1 | Leaves off a needed half symbol, or counts a half symbol as a whole one (with 1 symbol = 2, shows 5 as 2 or 3 symbols) | S.1.k2 |
| `half_symbol_whole` | 1 | Counts a half symbol as a whole one (with 1 symbol = 2, reads 3 and a half symbols as 8 instead of 7) | S.2.k2 |
| `higher_is_heavier` | 1 | Thinks the side of a balance that goes up is the heavier side | M.2.k4 |
| `hour_hand_ignores_minutes` | 1 | Reads the hour from the number the hour hand is nearest, not the one it has just passed (reads 4:50 as 5:50) | M.7.k3 |
| `ignore_extra_ten` | 1 | Misses the ten hiding in 10+ ones | NPV.2.k5 |
| `ignored_side_lengths` | 1 | Uses only part of the clue: picks a square for '4 square corners, 2 long and 2 short sides' | GS.1.k5 |
| `minus_zero_is_zero` | 1 | Thinks taking away 0 leaves 0 (5 − 0 = 0), mixing up 'take away nothing' with 'take away all' | AS.2.k2 |
| `minute_number_as_minutes` | 1 | Reads the number the minute hand points to as the minutes (hand on 7 read as 7 minutes, writes 6:07 for 6:35) | M.7.k3 |
| `minutes_first` | 1 | Compares the minutes before the hours (thinks 4:45 is later than 5:15 because 45 > 15) | M.6.k1 |
| `missed_the_turn` | 1 | Says a shape was slid when it was turned (it moved and also points a new way) | GP.2.k4 |
| `missing_hyphen` | 1 | Spells the words correctly but leaves out the hyphen (thirty five for thirty-five) | NPV.5.k3 |
| `missing_zero` | 1 | Leaves out the zero that holds the tens place (1 hundred, 0 tens, 5 ones → 15) | NPV.1.k5 |
| `named_a_part` | 1 | Names one of the pieces instead of the new shape they make | GS.1.k7 |
| `named_the_whole` | 1 | Names the big shape instead of the pieces it is made from | GS.1.k7 |
| `near_double_no_adjust` | 1 | Uses the double for a near double but doesn't adjust by 1 (7 + 8 answered 14 or 16) | AS.2.k4 |
| `next_ten_up` | 1 | Always goes to the next ten up, even when the ten below is nearer (72 → 80) | NPV.3.k5 |
| `no_unit` | 1 | Writes an amount of money with no £ or p (writes 20 for 20p) | M.3.k1 |
| `not_fewest` | 1 | Makes the amount correctly but with more coins than needed (four 10p coins for 40p instead of two 20p) | M.4.k3 |
| `not_lined_up` | 1 | Compares where the far ends are without lining up the starts (thinks a short strip pushed along is longer) | M.2.k1 |
| `off_centre_line` | 1 | Thinks any line on a symmetric shape is a line of symmetry, even when it is not through the middle | GS.1.k6 |
| `one_group_only` | 1 | Gives the size of one group instead of the total (7 and 4 → 7) | AS.1.k1 |
| `one_part_only` | 1 | Finds one equal part but not the number of parts asked (gives 1/4 of 12 = 3 when asked for 3/4) | F.1.k5 |
| `one_step_only` | 1 | Stops after the first calculation of a two-step problem, or adds only two of three numbers (12, +5, −4 → 17) | AS.1.k15 |
| `ones_as_tens` | 1 | Thinks a ones digit is worth tens | NPV.2.k3 |
| `ones_changed` | 1 | Changes the ones digit by 1 instead of the tens digit (10 more than 34 → 35) | AS.3b.k1 |
| `opposite_position` | 1 | Uses the opposite position word (says in front of for behind, or above for below) | GP.2.k1 |
| `other_face` | 1 | Draws round a different face from the one asked for (picks a triangle for the square bottom of a pyramid, or a rectangle for the end of a prism) | GS.3.k2 |
| `outline_only` | 1 | Checks only the outline of a picture and misses a part that is only on one side | GS.1.k6 |
| `overlap_not_counted` | 1 | Counts only one part of a circle and leaves out the overlap when asked how many have a property | GS.4.k5 |
| `parity_from_tens` | 1 | Decides odd or even from the tens digit, not the ones digit (thinks 38 is odd because 3 is odd) | MD.1.k1 |
| `picked_middle` | 1 | Chooses the go-between (the thing named in both statements) as the longest/tallest or shortest | M.2.k3 |
| `prism_pyramid_confused` | 1 | Mixes up pyramids and prisms | GS.2.k1 |
| `product_as_sum` | 1 | Thinks the product is the sum (product of 4 and 2 → 6) | MD.2.k6 |
| `rigid_partition` | 1 | Only knows the standard split (47 = 40 + 7) and gives just the ones digit | NPV.2.k5 |
| `rounded_down_tens_digit` | 1 | Keeps the tens digit and drops the ones, even when the next ten is nearer (47 → 40) | NPV.3.k5 |
| `row_column_confused` | 1 | Mixes up rows and columns: moves along a row (one more) when asked for the number below, or down a column (ten more) when asked for the one to the right (below 46 → 47) | NPV.3.k4 |
| `size_is_value` | 1 | Judges a coin's value by its size (thinks 2p is worth more than 5p because the 2p coin is bigger) | M.3.k1 |
| `size_matters` | 1 | Thinks size decides a shape's name ('it's a hexagon because it's big') | GS.1.k5 |
| `solid_name_for_flat` | 1 | Names the solid object instead of the flat shape of its face (calls a coin's face a cylinder) | GS.4.k2 |
| `solid_seen_as_flat` | 1 | Calls a 3-D solid flat, often naming it after its face (a cube 'is a square') | GS.4.k1 |
| `start_as_rule` | 1 | Describes the growth by the first step's size instead of the change between steps (towers 3, 5, 7 → grows by 3) | GP.1.k3 |
| `start_for_end` | 1 | Gives the start time when asked when something ends | M.6.k4 |
| `start_not_zero` | 1 | Reads the number at the far end when the object doesn't start at 0 (says 10 cm for an object from 3 to 10) | M.1.k2 |
| `started_with_smaller` | 1 | Always counts on from the first number, even when it is the smaller one (3 + 14: counts on 14 from 3) | AS.1.k4 |
| `teen_ordinal_suffix` | 1 | Uses st, nd or rd for 11, 12 and 13 (11st, 12nd, 13rd) instead of th | NPV.5.k4 |
| `teen_ty` | 1 | Mixes up 'teen' and 'ty' numbers (fourteen and forty) | NPV.2.k6 |
| `tens_from_ones` | 1 | Takes the tens digit away from the ones (76 − 30 → 73) | AS.3b.k3 |
| `tens_to_ten` | 1 | Finding change from £1, makes both the tens and the ones add to 10 (35p + 75p), so the change is 10p too much | M.5.k3 |
| `th_for_every_number` | 1 | Writes th after every position (22th, 31th, 3th) | NPV.5.k4 |
| `took_ones_from_tens` | 1 | Takes the ones away from the tens digit (67 − 4 → 27) | AS.3a.k5 |
| `total_as_part` | 1 | Uses the whole as one of the parts when writing the sentence (parts 6 and 2, whole 8 → writes 6 + 8 = 14) | AS.1.k2 |
| `turned_other_way` | 1 | Measures the turn in the opposite direction (calls a quarter turn anticlockwise a three-quarter turn) | GP.2.k5 |
| `unbundled` | 1 | Counts every cube as a one instead of making tens | NPV.2.k1 |
| `unit_confused` | 1 | Mixes up pence and pounds (picks the £2 coin for 2p, or writes 50p as £50) | M.3.k1 |
| `vertices_edges_confused` | 1 | Mixes up edges and vertices (gives a cube's 12 edges as its vertices) | GS.2.k2 |
| `whole_number` | 1 | Gives the whole number instead of one digit's value | NPV.2.k3 |
| `word_sign_mixup` | 1 | Matches a multiplication word (lots of, times) to ÷ or a division word (share, divide) to × | MD.2.k6 |
| `wrong_column` | 1 | Reads the day from the column next to the date on a calendar | M.8.k1 |
| `wrong_denominator` | 1 | Picks a shape with the right number shaded but the wrong number of equal parts (picks 1 shaded of 4 for 1/3) | F.1.k3 |
| `wrong_row` | 1 | Reads the row above or below the one asked about (gives Play's time for Painting) | M.6.k4 |
| `wrote_side_by_side` | 1 | Writes the tens number and the ones side by side (30 + 5 written as 305) | AS.3a.k1 |

## Y2

Ids added in the Year 2 round-1 fixes (2026-11-28), seeded into the registry on 2026-12-15. `added_tens_to_ones` was used with two opposite meanings; AS.1.k11's use is now `added_ones_to_tens`.

| id | meaning | used in |
|---|---|---|
| `chose_equal` | Says two different fractions are the same, often because each has 1 shaded part (calls 1/3 and 1/4 of the same bar the same) | EXT.1.k4 |
| `counted_objects_not_groups` | Counts the shaded objects instead of the shaded groups when the set is in equal groups (writes 2 as the top number for 1 of 4 groups of 2) | F.1.k4 |
| `read_last_mark` | Gives the last whole unit the end has passed instead of the nearest one (says 6 cm for a strip that ends just before 7) | M.1.k2 |
| `to_hour_as_hour` | Uses the hour after "to" as the hour (sets twenty-five to seven as 7:35 instead of 6:35) | M.7.k3 |
| `past_for_to` | Gives the minutes past when asked how many minutes to the next hour (at 6:40, says 40 minutes to 7, not 20) | M.7.k3 |
| `before_after_confused` | Mixes up before and after (asked what comes after Tuesday, says Monday) | M.8.k1 |
| `greater_less_swapped` | Mixes up the words "greater than" and "less than" (says 8 is less than 5) | NPV.4.k1 |
| `ones_first_less` | Picks the number with fewer ones as "less", ignoring the tens (says 41 is less than 38 because 1 < 8) | NPV.4.k2 |
| `cardinal_for_ordinal` | Reads a position as the counting number (says twenty-three for 23rd instead of twenty-third) | NPV.5.k4 |

## Y3

Ids added by the Year 3 fan-out (2026-12-15). Proposed by batch authors, merged by the Y3 coordinator.

| id | meaning | first used in |
|---|---|---|
| `forgot_to_double` | Uses the fact from the half-size table and forgets to double it (7 × 4 → 14, the answer to 7 × 2; 6 × 8 → 24, the answer to 6 × 4) | MA.Y3.MD.1.k3 |
| `first_digit_as_tens` | Takes the first digit of a three-digit number as the tens digit, as in two-digit numbers (says the tens digit of 746 is 7) | MA.Y3.NPV.2.k3 |
| `last_digit_as_tens` | Takes the last digit of a three-digit number as the tens digit, naming places from the wrong end (says the tens digit of 408 is 8) | MA.Y3.NPV.2.k3 |
| `zero_place_skipped` | Skips a zero digit when naming places, so the hundreds digit is read one place too low (says the 5 in 503 is worth 50) | MA.Y3.NPV.2.k3 |
| `rounded_down_hundreds_digit` | Keeps the hundreds digit and drops the tens and ones, even when the next hundred is nearer (in an estimate, rounds 279 to 200, so 412 + 279 is "about 600") | MA.Y3.AS.3.k1 |
| `added_all_numbers` | Adds every number in a balance sentence, ignoring where the = is (for 8 + 7 = ? + 9 writes 24) | MA.Y3.AS.4.k5 |
| `rule_from_column` | Gives the step between the inputs as the rule, reading down the table instead of across from in to out (in 4, 9, 14 and out 14, 19, 24: says the rule is + 5, not + 10) | MA.Y3.AS.4.k6 |
| `bigger_subtrahend_bigger` | Thinks taking away a bigger number leaves more, so points the sign the wrong way (says 500 − 210 > 500 − 199 because 210 > 199) | MA.Y3.AS.4.k11 |
| `added_to_hundreds` | Adds the ones or tens to the hundreds digit instead of their own column (345 + 3 → 645; 345 + 30 → 645) | MA.Y3.AS.1a.k1 |
| `no_new_hundred` | Doesn't turn ten tens into a new hundred, so the hundreds digit stays the same (395 + 10 → 305; 356 + 271 → 527) | MA.Y3.NPV.1.k5 |
| `ten_not_taken` | Exchanges a ten for ten ones but leaves the tens digit as it was (461 − 5 → 466; 63 − 28 → 45) | MA.Y3.AS.1a.k1 |
| `hundred_not_taken` | Exchanges a hundred for ten tens but leaves the hundreds digit as it was (412 − 30 → 482; 405 − 10 → 495) | MA.Y3.AS.1b.k3 |
| `hundreds_face_value` | Uses the one-digit fact but forgets the numbers are hundreds (900 − 600 answered 3; 200 + 500 answered 7) | MA.Y3.AS.1c.k2 |
| `hundreds_added_to_tens` | Adds the hundreds to the tens digit instead of the hundreds digit (352 + 400 → 392) | MA.Y3.AS.1c.k2 |
| `hundreds_from_tens` | Takes the hundreds away from the tens digit instead of the hundreds digit (645 − 200 → 625) | MA.Y3.AS.1c.k2 |
| `swap_hundreds_tens` | Swaps the hundreds and tens digits of a number (puts 750 at 570 on a 0 to 1000 line) | MA.Y3.NPV.4.k2 |
| `times_ten_for_nine` | Uses the 10 times fact for a 9 times fact and doesn't take one lot away (6 × 9 → 60) | MA.Y3.EXT.1.k1 |
| `multiplied_ones_only` | Multiplies only the ones of a two-digit number and leaves the tens as they were (12 × 3 → 16, from 10 + 2 × 3) | MA.Y3.MD.3.k2 |
| `ten_swapped_for_one` | When exchanging, swaps a ten for just one one instead of ten ones (says 56 is 4 tens and 7 ones) | MA.Y3.NPV.4.k6 |
| `gave_tens_digit` | Gives the tens digit when asked how many tens make the whole number, forgetting the tens inside the hundreds (says 450 is 5 tens, not 45) | MA.Y3.NPV.4.k6 |
| `half_rounded_down` | Takes a number ending in 5 down to the ten below instead of up (says 85 is nearest to 80, not 90) | MA.Y3.NPV.4.k9 |
| `looked_at_ones` | Rounds to the nearest hundred by looking at the ones digit instead of the tens (says 349 rounds to 400 because of the 9) | MA.Y3.NPV.4.k9 |
| `rounded_to_ten` | Rounds to the nearest ten when asked for the nearest hundred (gives 360 for 362 to the nearest hundred) | MA.Y3.NPV.4.k9 |
| `zero_wrong_place` | Writes a zero placeholder but in the wrong place (three hundred and fifty → 305; four hundred and six → 460) | MA.Y3.NPV.5.k2 |
| `parity_from_first_digit` | Decides odd or even from the first (hundreds) digit, not the ones digit (thinks 427 is even because 4 is even) | MA.Y3.NPV.1.k8 |
| `took_from_hundreds` | Takes the tens or ones away from the hundreds digit instead of their own column (10 less than 243 → 143) | MA.Y3.NPV.1.k5 |
| `added_factors` | Adds the two numbers instead of multiplying them (an array of 2 rows of 5 called 2 + 5 = 7 dots; 6 jumps of 4 → 10; 36 × 10 → 46) | MA.Y3.MD.2.k2 |
| `times_zero_unchanged` | Thinks multiplying by 0 leaves the number the same, mixing it up with × 1 (7 × 0 answered 7) | MA.Y3.MD.2.k7 |
| `wrong_number_of_places` | Moves the digits the wrong number of places when multiplying by 10 or 100: one place for × 100 (7 × 100 → 70) or two places for × 10 (36 × 10 → 3600) | MA.Y3.MD.2.k9 |
| `ones_not_multiplied` | Splits a two-digit number, multiplies the tens part but adds the ones on without multiplying them (14 × 3 → 30 + 4 = 34) | MA.Y3.MD.2.k10 |
| `missed_a_factor` | Multiplies only two of three numbers, usually after pairing the easy two (4 × 9 × 5 → 20) | MA.Y3.MD.2.k12 |
| `ones_not_divided` | Splits a two-digit number, divides the tens part but adds the other part on without dividing it (36 ÷ 3 → 10 + 6 = 16) | MA.Y3.MD.2.k13 |
| `leftover_ten_dropped` | Shares the tens, then drops the spare ten instead of exchanging it for ones (74 ÷ 2 → 32: 7 tens ÷ 2 = 3 tens, 4 ones ÷ 2 = 2) | MA.Y3.MD.2.k14 |
| `hundreds_not_first` | Compares the tens (or ones) before the hundreds, so picks the number with more tens (thinks 798 > 806 because 9 tens is more than 0 tens) | MA.Y3.NPV.3.k3 |
| `zero_in_front` | Puts the 0 first when making the smallest number from digit cards, leaving only a 2-digit number (4, 0 and 7 → 47 instead of 407) | MA.Y3.NPV.6.k2 |
| `digits_not_lined_up` | Compares first digits without lining up the places, so treats a 2-digit number as big (thinks 87 is more than 245 because 8 > 2) | MA.Y3.NPV.3.k4 |
| `wrong_conversion_factor` | Uses the wrong number of small units in one big unit when converting: 10 instead of 100, or 100 instead of 1000 (4 m → 40 cm; 3 cm → 300 mm; 2 kg → 200 g) | MA.Y3.M.1.k4 |
| `ignored_measure_unit` | Works with the numbers and ignores the units, comparing or adding them as if the units were the same (thinks 900 g is heavier than 2 kg because 900 > 2; 2 m + 50 cm → 52 cm) | MA.Y3.M.1.k7 |
| `ignored_scale_numbers` | Judges which is more by how high the water or how far round the needle looks, without reading the numbers on two different scales (picks a 500 ml jug filled to 300 ml over a 1000 ml jug filled to 400 ml) | MA.Y3.M.1.k2 |
| `mass_capacity_confused` | Mixes up mass and capacity: picks a capacity unit or tool for how heavy something is, or a mass one for how much liquid (says a dog's mass is 20 litres; picks a weighing scale to find how much juice is in a bottle) | MA.Y3.M.1.k3 |
| `how_long_means_length` | Reads "how long" as a length even when it asks about time, so picks a ruler to find how long a film lasts | MA.Y3.M.1.k3 |
| `area_for_perimeter` | Finds the area instead of the perimeter: counts the squares inside or multiplies the sides (a 3 by 2 rectangle → 6 instead of 10) | MA.Y3.M.2.k1 |
| `counted_edge_squares` | Counts the squares along the inside of the border instead of the unit edges, so each corner square counts once instead of twice (a 4 by 3 rectangle → 10 instead of 14) | MA.Y3.M.2.k1 |
| `two_sides_only` | Adds only the labelled sides and leaves out the equal sides that have no label (a 5 cm by 3 cm rectangle → 8 cm instead of 16 cm; a square with 7 m sides → 14 m) | MA.Y3.M.2.k3 |
| `missed_a_side` | Leaves out one side when adding round a shape whose sides are all labelled (a triangle with sides 4 cm, 6 cm and 7 cm → 10 cm) | MA.Y3.M.2.k3 |
| `perimeter_for_area` | Finds the perimeter instead of the area: counts the edges round the shape instead of the squares inside (a 5 by 2 rectangle → 14 instead of 10) | MA.Y3.EXT.2.k1 |
| `counted_marks_not_jumps` | Counts the marks on a number line instead of the equal jumps between them, so names the fraction with one part too many or stops a mark short (calls 2 jumps of 5 on a 0 to 1 line 2/6; puts 3/8 on the third mark, which is 2/8) | MA.Y3.F.3.k4 |
| `added_denominators` | Adds the bottom numbers as well as the top numbers when adding fractions with the same denominator (2/7 + 3/7 → 5/14) | MA.Y3.F.5.k3 |
| `added_to_top_and_bottom` | Makes an equivalent fraction by adding the same amount to the top as was added to the bottom, instead of multiplying (1/4 = ?/8 → 5, because 4 + 4 = 8 so 1 + 4 = 5) | MA.Y3.F.4.k3 |
| `changed_bottom_only` | Changes the bottom number of an equivalent fraction but keeps the top number (says 2/3 = 2/6; shades 3 of 8 parts to match 3/4) | MA.Y3.F.4.k1 |
| `twelve_not_added` | Writes an afternoon or evening time on a 24-hour clock without adding 12 to the hour (3:20 in the afternoon written as 03:20) | MA.Y3.M.4.k2 |
| `roman_order_ignored` | Ignores which side of the V or X an I is on, so treats IV and VI (or IX and XI) as the same (reads IV as 6, or picks XI for 9) | MA.Y3.M.4.k3 |
| `only_regular_counts` | Thinks only the neat, regular version of a polygon has that name (says a wonky 5-sided shape is not a pentagon because it doesn't look like the regular one) | MA.Y3.GS.1.k1 |
| `noon_midnight_confused` | Mixes up noon and midnight, often thinking 12 a.m. is noon (says 12:10 p.m. is just after midnight) | MA.Y3.M.5.k2 |
| `bigger_numerator_smaller` | Orders or compares same-denominator fractions back to front, applying the unit-fraction rule to the top numbers (thinks 5/6 is smaller than 1/6 because "bigger numbers make smaller fractions") | MA.Y3.F.6.k2 |
| `hour_not_changed` | Moves the minutes past an o'clock but leaves the hour as it was (after 3:50 going up in tens writes 3:00; 10 minutes before 7:05 sets 7:55) | MA.Y3.M.5.k4 |
| `pounds_to_ten` | Finding change from £10, makes the pounds add to 10 and the pence add to 100, so the change is £1 too much (price £7 and 20p, says the change is £3 and 80p) | MA.Y3.M.3.k9 |
| `height_for_change` | Picks the part of a line graph that ends at the highest point when asked where it rose the most, instead of the steepest part (picks Week 4 to 5 because Week 5 is highest, though the plant grew most from Week 2 to 3) | MA.Y3.EXT.4.k2 |
| `two_outcomes_equal` | Thinks two possible outcomes must be equally likely just because there are two of them (says a triangle and a circle are equally likely from a bag of 2 triangles and 6 circles) | MA.Y3.EXT.5.k1 |
| `unlikely_as_impossible` | Calls an outcome that could happen but probably won't 'impossible' (says picking the only triangle from a bag of 1 triangle and 5 circles is impossible) | MA.Y3.EXT.5.k1 |
| `months_alternate` | Thinks the months simply take turns between 31 and 30 days, so goes wrong where two 31-day months sit together (says August has 30 days because July has 31) | MA.Y3.M.6.k3 |
| `half_mark_rounded` | Reads a bar or pointer that stops halfway between two labelled marks as the mark above or below (reads a bar halfway between 20 and 30 on a scale of 10s as 20 or 30, not 25) | MA.Y3.S.2.k3 |
| `upright_only_perpendicular` | Thinks perpendicular lines must be one horizontal and one vertical, so says "neither" for two slanted lines that cross at a square corner | MA.Y3.GS.4.k1 |
| `not_touching_called_parallel` | Calls two lines parallel just because they don't touch on the page, though they get closer and would meet if drawn longer | MA.Y3.GS.4.k1 |
| `horizontal_vertical_swapped` | Mixes up the words horizontal and vertical (calls a side that goes straight up and down horizontal) | MA.Y3.GS.4.k1 |
| `slanted_not_parallel` | Thinks slanted sides can't be parallel (says a rhombus, or a rectangle tilted on dotty paper, has no parallel sides) | MA.Y3.GS.4.k2 |
| `pairs_counted_as_sides` | Counts the parallel sides instead of the pairs (says a rectangle has 4 pairs of parallel sides, not 2) | MA.Y3.GS.4.k2 |
| `diagonals_counted` | Counts a rectangle's corner-to-corner lines as lines of symmetry (says a rectangle has 4 lines of symmetry, not 2) | MA.Y3.EXT.3.k2 |
| `only_upright_lines` | Counts only the up-and-down and across fold lines and misses the slanted ones (says a square has 2 lines of symmetry, not 4) | MA.Y3.EXT.3.k2 |
| `end_time_as_length` | Judges how long an activity lasts by when it ends, not by counting from its start to its end (thinks Music, 11:40 to 12:10, lasts longer than Swimming, 9:15 to 9:50, because it ends later) | MA.Y3.M.7.k2 |
| `arm_length_as_size` | Judges the size of an angle by how long its lines are, not by how far it opens (says a narrow angle drawn with long lines is greater than a right angle) | MA.Y3.GS.3.k3 |
| `acute_obtuse_swapped` | Mixes up the names acute and obtuse (calls a narrow 40° angle obtuse, or a wide 130° angle acute) | MA.Y3.GS.3.k3 |
| `columns_misaligned` | Lines the shorter number up on the left in a written method, so its tens go under the hundreds (345 + 21 → 555; 345 − 21 → 135) | MA.Y3.AS.2.k6 |

## R

Ids added by the Reception packs (2026-12-15, wave A).

| id | meaning | used in |
|---|---|---|
| `numeral_look_alike` | Mixes up numerals that look alike: 2 and 5, 6 and 9 (turned round), 7 and 1 (hears 6, taps 9) | N.1.k1, N.1.k2 |
| `took_whole_pool` | Doesn't stop at the number asked when counting out, and moves the whole pile (asked for 4 from 7, puts all 7 on the plate) | N.1.k5 |
| `counted_empty_spaces` | Counts the empty spaces in a ten frame instead of the counters (8 counters, says 2) | N.1.k6 |
| `counted_filled_spaces` | Counts the counters already in a ten frame when asked how many more make 10 (7 counters, says 7, not 3) | N.1.k6, N.3.k4 |
| `one_more_for_one_less` | Gives one more when asked for one less (one less than 6 → 7) | N.1.k8 |
| `longer_looks_more` | Judges a group by the space it takes up, not how many: thinks a spread-out row has more (3 boxes spread out vs 4 balls: says there are more boxes) | NP.2.k1, NP.2.k2 |
| `decade_not_changed` | At a new ten keeps the old ten instead of moving on: after 29 says "twenty-ten" (writes 210) or goes back to 20, instead of 30 | NP.1.k6 |
| `size_is_weight` | Judges weight by size: thinks the bigger thing is heavier (picks the big balloon, though the small stone's side of the balance went down) | M.1.k2 |
| `taller_holds_more` | Thinks the taller container always holds more (picks a tall thin glass over a short wide bowl that holds much more) | M.1.k3 |
| `length_for_capacity` | Treats a "holds more" question as a length question because the containers are different heights (chooses "long" for a tall glass and a wide bowl of water) | M.1.k4 |
| `gaps_in_measure` | Leaves gaps between the cubes when measuring, so counts too few (4 spaced cubes under a pencil that is 6 cubes long) | M.1.k5 |
| `measure_not_from_end` | Doesn't start the cube line at the end of the object: counts cubes sticking out past the start, or starts part-way along (says 8 for a pencil 6 cubes long) | M.1.k5 |

## Y1

Ids added by the Y1 coordinator (2026-12-15) from the Y1 maths packs (`src/content/packs/MA/Y1`). Y1 packs also reuse registered ids with their registered meaning; `unit_too_small` / `unit_too_big` and `ignored_unit` are used for units of time (M.2d.k1) in the same sense.

| id | meaning | used in |
|---|---|---|
| `tens_not_changed` | Counting in ones across a ten (or finding one more / one less), changes the ones but not the tens (67, 68, 69 → 60; one less than 60 → 69) | NPV.1.k5, NPV.3.k3 |
| `more_less_swapped` | Mixes up the words more and less/fewer: gives one less when asked for one more (one more than 4 → 3), picks the bigger group when asked which has fewer, or the more likely outcome when asked which is less likely | NPV.3.k1–k3, NPV.4.k7, NPV.4.k8, EXT.4.k1 |
| `counted_frame_spaces` | Counts the empty boxes of a ten frame as well as the dots, so gives the frame size (8 dots in a ten frame → 10) | NPV.2.k2, NPV.2.k3 |
| `lookalike_numeral` | Picks a numeral that looks like the one asked for (taps 9 for 6, or 7 for 1) | NPV.4.k1 |
| `wrong_ten` | Counts the ones right but from the wrong ten on a 0–30 line (reads an arrow 3 marks after 20 as 13) | NPV.4.k6 |
| `most_least_swapped` | Mixes up most and least (picks 18 as the least of 15, 9 and 18; picks a triangle for the most corners) | NPV.4.k9, GS.1a.k4 |
| `first_letter_guess` | Reads only the first letter of a number word and picks another number starting the same way (reads six as 7, ten as 2) | NPV.5.k2, NPV.5.k3 |
| `spelled_as_it_sounds` | Spells a number word the way it sounds (ate for eight, wun for one, forteen for fourteen) | NPV.5.k3, NPV.5.k4 |
| `built_from_ones_word` | Builds a teen word from the plain ones word without its spelling change (threeteen, fiveteen) | NPV.5.k4 |
| `dropped_ten` | Uses the small ones fact but leaves out the ten within 20 (13 + 4 answered 7 because 3 + 4 = 7; 17 − 4 answered 3) | AS.2.k3, AS.2.k4 |
| `bridge_added_whole` | After using part of a number to make 10, adds the whole number again (7 + 5: 7 + 3 = 10, then 10 + 5 = 15); the adding mirror of `bridge_whole_again` | AS.3.k3 |
| `groups_and_size_swapped` | Swaps the number of groups (or rows) and the number in each (writes 2 + 2 + 2 + 2 for 2 groups of 4; reads 2 rows of 5 as 5 rows of 2) | MD.1.k2, MD.1.k3, MD.1.k5 |
| `length_width_confused` | Judges width by height or length (says a tall, thin door is wider than a short, wide one) | M.1a.k1 |
| `attribute_word_confused` | Uses a comparison word for the wrong kind of measure (says "longer" for two jars when the question is how much they hold) | M.1a.k3 |
| `height_only` | Judges how much a container holds by its height or water level alone, ignoring width (says a tall thin glass holds more than a wide bowl) | M.1c.k1 |
| `not_end_to_end` | Measures with units that leave gaps or don't start at the end of the object, or accepts such a measure (4 clips with gaps → "4 clips long") | M.2a.k1 |
| `counted_past_end` | Counts every unit laid out, including those past the end or top of the object (tower of 10 cubes next to a teddy 7 cubes tall → 10) | M.2a.k1, M.2a.k2 |
| `first_digit_only` | Reads only the first digit of a two-digit hour on a digital clock (10:00 → one o'clock) | M.6.k2, M.6.k4 |
| `square_not_rectangle` | Thinks a square can't be a rectangle (says "false" to "this shape is a rectangle" for a square) | GS.1a.k1 |
| `oval_circle_confused` | Mixes up a circle and an oval (taps the oval when asked for the circle, or the other way) | GS.1a.k2 |
| `counted_start_twice` | Counts the first side or corner again on the way round a shape, so gets one too many (a hexagon has 7 corners) | GS.1a.k4 |
| `curve_counted_straight` | Counts a curved edge as a straight side (says a half circle has 2 straight sides) | GS.1a.k4 |
| `cube_not_cuboid` | Thinks a cube can't be a cuboid (says "false" to "this shape is a cuboid" for a cube) | GS.1b.k2 |
| `cone_pyramid_confused` | Mixes up a cone and a pyramid because both come to a point | GS.1b.k3 |
| `grew_by_one` | Adds 1 each step whatever the pattern grows by (towers of 2, 4, 6: says 7 next) | EXT.1.k3 |
| `longer_covers_more` | Judges which shape covers more by its longest side, not the space inside (a strip 7 squares long vs a 3 by 3 square: picks the strip) | EXT.6.k1 |

## Y4

Ids added with the Year 4 packs (2026-12-22).

| id | meaning | first used in |
|---|---|---|
| `ignored_thousands` | Reads only the hundreds, tens and ones blocks and leaves out the thousands (2 thousands and 345 → 345) | MA.Y4.NPV.6.k2 |
| `value_one_place_down` | Gives the value one place too small (says the 4 in 6418 is worth 40) | MA.Y4.NPV.6.k2 |
| `tens_for_hundreds` | Writes one zero for hundreds, so gives that many tens (26 hundreds → 260) | MA.Y4.NPV.6.k3 |
| `hundreds_for_tens` | Writes two zeros for tens, so gives that many hundreds (26 tens → 2600) | MA.Y4.NPV.6.k3 |
| `position_as_count_before` | Thinks the 24th person has 24 people in front, forgetting that the position counts the person too | MA.Y4.NPV.6.k5 |
| `rounded_twice` | Rounds to the nearest hundred first, then rounds that answer (7450 → 7500 → 8000) | MA.Y4.NPV.7.k2 |
| `looked_at_last_digit` | Rounds to the nearest pound by looking at the last pence digit, not all the pence (£6.29 → £7) | MA.Y4.F.8.k1 |
| `halfway_included` | Includes the upper halfway number, which really rounds up (says 75 is the largest that rounds to 70) | MA.Y4.NPV.7.k4 |
| `used_ten_range` | Uses the 5 below and 4 above for tens when rounding to 100 or 1000 (says 295 is the smallest that rounds to 300) | MA.Y4.NPV.7.k4 |
| `range_from_multiple` | Thinks the rounded number itself is the smallest or largest it could have been (300 for 300) | MA.Y4.NPV.7.k4 |
| `start_not_added` | Works out the steps but forgets where the count started (from 50, 4 steps of 7 → 28) | MA.Y4.NPV.1.k3 |
| `one_step_short` | Counts the starting number as the first step, so stops one step early | MA.Y4.NPV.1.k3 |
| `opposite_extreme` | Makes the smallest number when asked for the largest, or the other way round | MA.Y4.NPV.8.k3 |
| `same_first_digit_closest` | Thinks the closest number must have the same thousands digit (picks 5400 over 4950 as closest to 5000) | MA.Y4.NPV.8.k3 |
| `one_clue_only` | Uses only one of the clues, so the number fails another one | MA.Y4.NPV.8.k4 |
| `keyword_not_story` | Picks the operation from one word such as 'more' or 'fewer' without thinking who has more (465 is 120 fewer than Zainab → 465 − 120) | MA.Y4.AS.1.k5 |
| `gave_total_not_left` | Gives the total of the known parts, not what is left (spends £18 and £15 from £50 → £33) | MA.Y4.AS.3.k2 |
| `halved_total_first` | Halves the total before taking off the difference (total 30, difference 4 → 15 and 19) | MA.Y4.AS.3.k3 |
| `gave_other_number` | Finds both numbers but answers with the other one | MA.Y4.AS.3.k3 |
| `subtracted_same` | Takes the same number from the top and the bottom instead of dividing (9/12 → 6/9) | MA.Y4.F.1.k4 |
| `no_exchange_in_count` | Counts 1.8, 1.9, 1.10, without making a new whole (or a new tenth) from ten steps | MA.Y4.F.2.k1 |
| `tenths_as_hundredths` | Counts tenths (full rows) as if each were one hundredth (4 rows → 4 hundredths) | MA.Y4.F.2.k2 |
| `digits_added` | Adds the number of tenths to the number of hundredths (3 tenths and 5 hundredths → 8 hundredths) | MA.Y4.F.2.k2 |
| `ten_for_hundred` | Thinks ten hundredths make a whole (1 whole and 3 hundredths → 13 hundredths) | MA.Y4.F.2.k2 |
| `scale_wrong_place` | Counts each small step as a tenth when it is a hundredth, or the other way round (3.2 and 7 steps → 3.9) | MA.Y4.F.2.k3 |
| `read_as_whole_number` | Names the places as if there were no decimal point (says the 6 in 5.26 is ones) | MA.Y4.F.2.k4 |
| `decimal_place_too_low` | Puts a tenths digit in the hundredths (the 4 in 3.47 → 0.04) | MA.Y4.F.2.k4 |
| `subtracted_denominator` | Takes the denominator away from the amount instead of dividing by it (1/3 of 18 → 15) | MA.Y4.F.3.k2 |
| `wrong_fact` | Knows to divide but slips by one group in the division fact | MA.Y4.F.3.k2 |
| `denominator_as_answer` | Gives the denominator, the number of parts, instead of the size of one part | MA.Y4.F.3.k2 |
| `left_over_part` | Finds the parts that are left instead of the fraction asked for (3/4 of 24 → 6 left) | MA.Y4.F.3.k2 |
| `counted_parts` | Counts the parts along the line but not what each part is worth | MA.Y4.F.3.k3 |
| `answered_other_part` | Answers with the other part of the whole, such as how many were given away instead of how many are left | MA.Y4.F.3.k4 |
| `found_part_of_part` | Divides the known part again when it should be multiplied to find the whole (1/3 is 6, so whole → 2) | MA.Y4.F.3.k4 |
| `counted_all_as_d` | Adds the denominator to the part instead of multiplying (1/4 is 5, so whole → 9) | MA.Y4.F.3.k4 |
| `repeated_total` | Writes the total, or makes the empty gaps alone equal the total, ignoring the part already there | MA.Y4.F.4.k1 |
| `whole_not_total` | Makes the parts add to one whole instead of the fraction asked for (7/8 = 5/8 + 3/8) | MA.Y4.F.4.k1 |
| `parts_added` | Adds the total and the part instead of finding the difference | MA.Y4.F.4.k1 |
| `add_denominators` | Adds the denominators as well (1/6 + 3/6 → 4/12) | MA.Y4.F.4.k3 |
| `counted_start` | Counts the starting mark as the first jump, so lands one part short | MA.Y4.F.4.k3 |
| `wrong_operation` | Jumps the wrong way: back to add, or on to subtract | MA.Y4.F.4.k3 |
| `subtract_denominators` | Subtracts the denominators too, so only the numerators' difference is left (5/8 − 2/8 → 3) | MA.Y4.F.4.k3 |
| `missed_a_term` | Stops after the first two terms and leaves the third out | MA.Y4.F.4.k3 |
| `all_one_operation` | Uses the first sign for every term (9 − 3 + 2 worked as 9 − 3 − 2) | MA.Y4.F.4.k3 |
| `compared_first_only` | Picks the calculation with the biggest fraction in it without working them out | MA.Y4.F.4.k4 |
| `missed_a_part` | Takes away only one of the parts already there (7/9 = 2/9 + ?/9 + 1/9 → 5/9) | MA.Y4.F.4.k1 |
| `counted_unshaded` | Counts the parts that are not shaded | MA.Y4.F.4.k3 |
| `no_zero_placeholder` | Leaves out the 0 that holds the tenths place (4/100 → 0.4) | MA.Y4.F.5.k1 |
| `digits_swapped` | Writes the hundredths digit before the tenths digit (62 hundredths → 0.26) | MA.Y4.F.5.k1 |
| `point_left_out` | Writes how many squares are shaded without making it a decimal (37 squares → 37) | MA.Y4.F.5.k1 |
| `tenths_for_hundredths` | Shades a full row for each hundredth (0.04 → 4 rows) | MA.Y4.F.5.k1 |
| `tenths_as_hundredths_written` | Writes tenths in the hundredths place (7/10 → 0.07) | MA.Y4.F.5.k1 |
| `numerator_as_whole` | Writes the numerator as a whole number (7/10 → 7) | MA.Y4.F.5.k1 |
| `last_digit_only` | Counts only the hundredths digit and forgets that each tenth is ten hundredths (0.53 → 3/100) | MA.Y4.F.5.k1 |
| `ten_times_too_many` | Reads hundredths as tens of hundredths (0.06 → 60/100) | MA.Y4.F.5.k1 |
| `reads_decimal_as_whole` | Reads the digits after the point as a whole number (0.46 → zero point forty-six) | MA.Y4.F.5.k3 |
| `zero_not_said` | Skips the 0 after the point when reading (5.03 → five point three) | MA.Y4.F.5.k3 |
| `point_ignored` | Writes all the digits with no decimal point (two and thirty-five hundredths → 235) | MA.Y4.F.5.k3 |
| `digits_as_decimal` | Writes the numerator and denominator as the digits of a decimal (1/4 → 1.4) | MA.Y4.F.6.k1 |
| `quarter_mixup` | Mixes up the decimals for one quarter, one half and three quarters | MA.Y4.F.6.k1 |
| `denominator_as_decimal` | Uses the denominator as the tenths digit (1/4 → 0.4) | MA.Y4.F.6.k1 |
| `shifted_wrong_places` | Moves the digits one place instead of two, or two instead of one (34 ÷ 100 → 3.4) | MA.Y4.F.7.k1 |
| `shifted_wrong_way` | Moves the digits the wrong way, so the number gets bigger when dividing or smaller when multiplying | MA.Y4.F.7.k1 |
| `rounds_down_past` | Takes one off when rounding down (6.2 → 5) | MA.Y4.F.8.k1 |
| `half_rounds_down` | Rounds exactly halfway down (9.5 → 9) | MA.Y4.F.8.k1 |
| `point_removed` | Takes away the decimal point instead of rounding (3.7 → 37) | MA.Y4.F.8.k1 |
| `tenths_dropped` | Ignores the tenths and keeps the whole number (3.7 → 3) | MA.Y4.F.8.k1 |
| `biggest_digit_wins` | Picks the decimal with the biggest digit in it, whatever its place (0.09 > 0.20) | MA.Y4.F.9.k1 |
| `compared_wrong_way` | Picks the smaller when asked for the bigger, or the other way round | MA.Y4.F.9.k1 |
| `compares_tenths_first` | Compares the tenths before the ones (6.18 < 5.92 because 1 tenth < 9 tenths) | MA.Y4.F.9.k1 |
| `zeros_ignored` | Ignores zeros, so sees 0.70 and 0.07 as equal | MA.Y4.F.9.k1 |
| `sign_reversed_decimals` | Knows which is bigger but points the sign the wrong way | MA.Y4.F.9.k1 |
| `order_reversed` | Puts the numbers in order, but from the wrong end | MA.Y4.F.9.k3 |
| `just_below` | Picks a number a little below the gap instead of inside it | MA.Y4.F.9.k3 |
| `just_above` | Picks a number a little above the gap instead of inside it | MA.Y4.F.9.k3 |
| `pence_as_two_parts` | Adds the pounds and the pence separately but never turns 100p into a pound (£2.80 + £1.50 → £3.130) | MA.Y4.F.10.k1 |
| `wrong_operation_money` | Adds the amounts when asked to subtract, or the other way round | MA.Y4.F.10.k1 |
| `smaller_pence_from_larger` | Takes the smaller number of pence from the larger, whichever is on top (£5.20 − £2.70 → £3.50) | MA.Y4.F.10.k1 |
| `change_a_pound_out` | Subtracts the pounds and forgets that one pound was needed for the pence (£5 − £3.40 → £2.60 or £2.40) | MA.Y4.F.10.k2 |
| `tenths_not_exchanged` | Writes 13 tenths after the point instead of making a whole (0.8 + 0.5 → 0.13) | MA.Y4.F.10.k3 |
| `digits_misaligned` | Lines numbers up on the right instead of at the decimal point (2.5 + 1.34 → 1.59) | MA.Y4.F.10.k3 |
| `point_ignored_total` | Gives the number of tenths as a whole number (4 tenths + 3 tenths → 7) | MA.Y4.F.10.k3 |
| `decimals_dropped` | Cuts off the decimal part instead of rounding (9.7 → 9) | MA.Y4.F.10.k4 |
| `wrong_kind_of_measure` | Mixes up length, mass and capacity units (water in kg, length in g) | MA.Y4.M.1.k1 |
| `unit_wrong_size` | Accepts a sensible-looking number with a unit of the wrong size (a door 2 cm high) | MA.Y4.M.1.k1 |
| `wrong_factor` | Uses the wrong number to change units (3 m → 3000 cm) | MA.Y4.M.1.k3 |
| `parts_joined` | Joins the two numbers without changing the unit (2 m 5 cm → 25 cm) | MA.Y4.M.1.k3 |
| `half_as_five` | Reads .5 as 5 small units instead of half of the big one (2.5 m → 205 cm) | MA.Y4.M.1.k3 |
| `compared_numbers_only` | Compares the numbers and ignores the units (thinks 5 m is less than 200 cm) | MA.Y4.M.1.k3 |
| `read_in_cm` | Reads the centimetres when asked for millimetres | MA.Y4.M.1.k2 |
| `followed_the_column` | Follows the pattern down the column instead of the rule across (1000, 2000, 3000 for 1, 2, 4 kg) | MA.Y4.M.1.k5 |
| `area_not_perimeter` | Multiplies the sides to get the area instead of adding round the edge (6 cm by 4 cm → 24 cm) | MA.Y4.M.2.k1 |
| `one_side_missed` | Leaves out one of the sides, often an unlabelled one | MA.Y4.M.2.k1 |
| `labels_only` | Adds only the lengths written on the shape and leaves out the missing edges | MA.Y4.M.2.k2 |
| `added_edges` | Adds two edges to find a missing one when it should subtract | MA.Y4.M.2.k2 |
| `wrong_direction_edge` | Uses the edges that go up to find one that goes across, or the other way round | MA.Y4.M.2.k2 |
| `one_side_only` | Gives the length of one side of a regular shape instead of all of them | MA.Y4.M.2.k1 |
| `added_side_count` | Adds the number of sides to the length instead of multiplying | MA.Y4.M.2.k1 |
| `not_halved` | Takes off two known sides but forgets to share what is left between two sides (P = 24, side 5 → 14) | MA.Y4.M.2.k4 |
| `took_one_side` | Takes one known side off the perimeter and stops | MA.Y4.M.2.k4 |
| `halved_square` | Shares the perimeter by 2 instead of by the number of sides | MA.Y4.M.2.k4 |
| `subtracted_sides` | Subtracts the number of sides from the perimeter instead of dividing | MA.Y4.M.2.k4 |
| `missed_step` | Finds the distance once round but leaves out the next step (the gate, the number of laps or the cost) | MA.Y4.M.2.k5 |
| `counted_whole_box` | Counts all the squares in the box round the shape, including the empty corner | MA.Y4.M.3.k1 |
| `longest_is_biggest` | Thinks the longest shape, or the one with the longest edge, has the biggest area | MA.Y4.M.3.k1 |
| `area_as_sum` | Chooses side lengths that add up to the area instead of multiplying to make it (area 8 → 4 by 4) | MA.Y4.M.3.k1 |
| `subtracted_for_side` | Takes the side away from the area instead of dividing (12 squares, 4 long → 8) | MA.Y4.M.3.k1 |
| `perimeter_not_area` | Adds round the edge when asked for the area (8 by 3 → 22) | MA.Y4.M.3.k3 |
| `sides_added` | Adds the length and the width instead of multiplying (6 by 6 → 12) | MA.Y4.M.3.k3 |
| `subtracted_side` | Takes the known side away from the area instead of dividing (area 35, side 5 → 30) | MA.Y4.M.3.k4 |
| `area_treated_as_perimeter` | Works back as if the area were the perimeter | MA.Y4.M.3.k4 |
| `pounds_pence_swapped` | Writes the pence as pounds and the pounds as pence (£3 and 17p → £17.03) | MA.Y4.M.4.k2 |
| `not_compared` | Decides without comparing the total of the coins with the price | MA.Y4.M.4.k2 |
| `price_as_change` | Gives the price instead of the change | MA.Y4.M.4.k2 |
| `quantity_missed` | Counts something once when the story buys two or more of it | MA.Y4.F.10.k2 |
| `step_missed_total` | Finds the total cost and stops, when the question asks for the change or what is left | MA.Y4.F.10.k2 |
| `start_ignored` | Reads the number at the end of the object without noticing that it doesn't start at 0 | MA.Y4.M.4.k4 |
| `tool_too_small` | Chooses a tool much too small for the length | MA.Y4.M.4.k4 |
| `tool_too_big` | Chooses a tool much too big for a small object | MA.Y4.M.4.k4 |
| `ones_not_added` | Counts only the small marks after the last centimetre | MA.Y4.M.4.k4 |
| `estimate_too_small` | Gives an estimate far smaller than the real thing (a lamp post 50 cm high) | MA.Y4.M.1.k1 |
| `estimate_too_big` | Gives an estimate far bigger than the real thing | MA.Y4.M.1.k1 |
| `counted_units_only` | Counts how many times the known length fits but doesn't use how long it is | MA.Y4.M.1.k1 |
| `same_as_known` | Gives the known length again instead of comparing the two | MA.Y4.M.1.k1 |
| `nearest_label` | Reads the closest numbered mark instead of the exact level | MA.Y4.M.4.k6 |
| `poured_not_left` | Gives how much was poured out instead of how much is left | MA.Y4.M.4.k6 |
| `temperature_too_hot` | Chooses a temperature far too hot for the situation (15 °C for snow) | MA.Y4.NPV.3.k1 |
| `temperature_too_cold` | Chooses a temperature far too cold for the situation (6 °C for hot tea) | MA.Y4.NPV.3.k1 |
| `minutes_mirrored` | Counts the minutes round the wrong way from 12 (20 past shown as 40) | MA.Y4.M.5.k2 |
| `number_plus_marks` | Adds the number on the clock to the extra marks (hand 3 marks past 7 → 10 minutes) | MA.Y4.M.5.k2 |
| `half_day_not_changed` | Counts past 12 but keeps the same a.m. or p.m. | MA.Y4.M.5.k4 |
| `added_ten` | Adds or takes away 10 instead of 12 when changing between 12-hour and 24-hour time (7 p.m. → 17:00) | MA.Y4.M.5.k4 |
| `already_gone` | Picks a bus or train that has already left | MA.Y4.M.5.k5 |
| `not_the_next` | Picks a later one, not the first one after the time given | MA.Y4.M.5.k5 |
| `wrong_row_read` | Reads the wrong row or column of the timetable, so uses a different stop | MA.Y4.M.5.k5 |
| `hour_is_100` | Uses 100 minutes in an hour or 100 seconds in a minute | MA.Y4.M.6.k1 |
| `year_is_ten_months` | Uses 10 months in a year | MA.Y4.M.6.k1 |
| `week_is_five_days` | Counts only school days in a week | MA.Y4.M.6.k1 |
| `wrong_time_fact` | Uses the wrong number for the unit of time | MA.Y4.M.6.k1 |
| `quarter_as_25` | Uses 25 for a quarter, as if an hour had 100 minutes | MA.Y4.M.6.k1 |
| `part_hour_wrong` | Finds the whole hours but names the wrong part for the minutes left over | MA.Y4.M.6.k1 |
| `went_back_in_time` | Counts back from the start time instead of on to the end | MA.Y4.M.6.k3 |
| `gave_end_minutes` | Reads the minutes of the finish time instead of finding how long passed | MA.Y4.M.6.k3 |
| `weeks_as_days` | Adds the number of weeks as if they were days (two weeks after the 7th → the 9th) | MA.Y4.M.6.k4 |
| `first_row_ignored` | Counts one week too many when finding the second or third of a day in a month | MA.Y4.M.6.k4 |
| `end_date_as_gap` | Gives the end date instead of how many days pass | MA.Y4.M.6.k4 |
| `steps_not_years` | Counts the steps on a timeline but not how many years each is worth | MA.Y4.M.6.k4 |
| `small_angles_only` | Calls a triangle acute-angled because it has some acute angles, without checking the biggest one | MA.Y4.GS.1.k1 |
| `shape_look` | Judges a triangle by how it looks or which way up it is, not by its side lengths | MA.Y4.GS.1.k2 |
| `two_not_three` | Stops after finding two equal sides and doesn't check the third | MA.Y4.GS.1.k2 |
| `not_touching_is_parallel` | Thinks lines are parallel because they don't touch in the picture, even when they get closer | MA.Y4.GS.1.k3 |
| `tilted_not_special` | Doesn't see a right angle or parallel lines when they are tilted | MA.Y4.GS.1.k3 |
| `sides_not_pairs` | Counts the parallel sides one by one instead of in pairs | MA.Y4.GS.1.k3 |
| `one_pair_missed` | Finds some of the parallel pairs but misses another | MA.Y4.GS.1.k3 |
| `line_words_mixed` | Mixes up line, line segment, ray, parallel and perpendicular | MA.Y4.GS.1.k3 |
| `parallel_pairs_mixed` | Mixes up shapes with one pair of parallel sides and shapes with two | MA.Y4.GS.1.k4 |
| `equal_or_right_mixed` | Mixes up having equal sides with having right angles (calls a rectangle a rhombus) | MA.Y4.GS.1.k4 |
| `overlap_ignored` | Counts only the outer part of a Venn circle and forgets the overlap | MA.Y4.GS.1.k5 |
| `one_rule_only` | Checks only one rule when placing a shape in a Venn diagram | MA.Y4.GS.1.k5 |
| `whole_diagram` | Counts everything inside either circle instead of one circle | MA.Y4.GS.1.k5 |
| `straight_up_corner` | Puts the last corner of a parallelogram straight above the first, so opposite sides aren't parallel | MA.Y4.GS.1.k4 |
| `two_pairs_drawn` | Draws a shape with two pairs of parallel sides when asked for a trapezium | MA.Y4.GS.1.k4 |
| `equal_sides_is_regular` | Calls a polygon regular when only its sides (or only its angles) are equal | MA.Y4.GS.1.k7 |
| `curves_allowed` | Thinks a shape with a curved side is a polygon | MA.Y4.GS.1.k7 |
| `five_six_seven_mixed` | Mixes up pentagon, hexagon, heptagon and octagon | MA.Y4.GS.1.k7 |
| `visible_only` | Counts only the faces you can see in the drawing | MA.Y4.GS.1.k8 |
| `edges_for_vertices` | Mixes up edges (lines) and vertices (corners) | MA.Y4.GS.1.k8 |
| `solids_mixed` | Mixes up solids that look alike, such as cones and pyramids or prisms and pyramids | MA.Y4.GS.1.k8 |
| `arm_length` | Thinks an angle is bigger because its lines are drawn longer | MA.Y4.GS.2.k2 |
| `right_angle_100` | Thinks a right angle is 100° instead of 90° | MA.Y4.GS.2.k2 |
| `direction_not_opening` | Names an angle by the way it points instead of how far it opens | MA.Y4.GS.2.k2 |
| `near_90_is_right` | Calls an angle near 90° a right angle | MA.Y4.GS.2.k2 |
| `whole_turn_100` | Thinks a whole turn is 100° | MA.Y4.GS.2.k3 |
| `fraction_top_number` | Uses the top number of the fraction as the number of right angles | MA.Y4.GS.2.k3 |
| `turn_as_percent` | Uses 25, 50, 75, 100 for quarter turns instead of multiples of 90 | MA.Y4.GS.2.k3 |
| `other_way_turn` | Gives the size of the rest of the turn, not the part shown by the curve | MA.Y4.GS.2.k3 |
| `largest_first` | Puts the items from largest to smallest when asked for smallest first | MA.Y4.GS.2.k4 |
| `slanted_line_no` | Thinks a line of symmetry must be upright or level, so says no to a slanted one | MA.Y4.GS.3.k1 |
| `sides_rule_everywhere` | Uses 'as many lines as sides' for a shape that isn't regular | MA.Y4.GS.3.k2 |
| `half_the_sides` | Counts only the lines through opposite corners of a regular polygon | MA.Y4.GS.3.k2 |
| `slid_not_flipped` | Slides the shape across the mirror line instead of flipping it | MA.Y4.GS.4.k1 |
| `half_turned` | Turns the half upside down instead of reflecting it | MA.Y4.GS.4.k1 |
| `mirror_distance_wrong` | Flips the shape but puts it the wrong distance from the mirror line | MA.Y4.GS.4.k1 |
| `coords_swapped` | Writes or reads coordinates the wrong way round (up first, so (3, 5) becomes (5, 3)) | MA.Y4.GP.1.k1 |
| `counted_the_gap` | Counts the empty squares between the two shapes instead of how far a corner moves | MA.Y4.GP.2.k1 |
| `translation_reversed` | Describes the move from the end back to the start | MA.Y4.GP.2.k1 |
| `across_up_swapped` | Mixes up the left/right part and the up/down part of a move | MA.Y4.GP.2.k1 |
| `counted_the_points` | Counts the points on the way, including the start, instead of the steps between them | MA.Y4.GP.2.k2 |
| `one_direction_only` | Counts only the across part or only the up part of a route | MA.Y4.GP.2.k2 |
| `only_one_turned` | Turns round only one part of a route when going back | MA.Y4.GP.2.k2 |
| `same_way_again` | Gives the same directions again instead of the way back | MA.Y4.GP.2.k2 |
| `added_coordinates` | Adds the two coordinates instead of finding the difference | MA.Y4.GP.2.k2 |
| `rounded_to_line` | Draws a bar to the nearest line on the scale when the number is between two lines | MA.Y4.S.1.k1 |
| `axes_swapped` | Plots the time up the side and the amount along the bottom | MA.Y4.S.1.k2 |
| `key_subtracted` | Takes the key away from the number instead of dividing by it | MA.Y4.S.2.k3 |
| `total_for_difference` | Adds two amounts when asked for the difference (how many more) | MA.Y4.S.2.k1 |
| `read_one_row_only` | Gives the value of one row instead of using it to work out the answer | MA.Y4.S.2.k1 |
| `counted_categories` | Counts the rows of a table instead of adding the frequencies | MA.Y4.S.2.k1 |
| `difference_for_total` | Subtracts when asked for the total | MA.Y4.S.2.k2 |
| `half_symbol_as_one` | Counts half a symbol as 1 instead of half the key | MA.Y4.S.2.k3 |
| `end_value_for_change` | Gives the last reading instead of how much it changed | MA.Y4.S.2.k4 |
| `latest_is_highest` | Picks the last point on a time graph as the highest or lowest | MA.Y4.S.2.k4 |
| `read_label_not_dots` | Reads the number under the pile instead of counting the dots above it | MA.Y4.S.2.k5 |
| `one_pile_only` | Counts only one pile when the question says 'or more' | MA.Y4.S.2.k5 |
| `biggest_number_most_common` | Picks the biggest number on the line as the most common | MA.Y4.S.2.k5 |
| `read_dots_not_label` | Gives the height of the tallest pile instead of the number under it | MA.Y4.S.2.k5 |
| `missed_a_row` | Misses out one of the rows when finding a total | MA.Y4.S.2.k1 |
| `order_of_mention` | Puts people in the order the clue names them, without using the words | MA.Y4.EXT.1.k1 |
| `other_end` | Gives the item at the wrong end of the order | MA.Y4.EXT.1.k1 |
| `only_one_ages` | Forgets that everyone gets older, so changes only one person's age | MA.Y4.EXT.1.k2 |
| `wrong_way_in_time` | Goes back in time instead of forward, or the other way round | MA.Y4.EXT.1.k2 |
| `gap_grows` | Thinks the difference between two ages changes as time goes by | MA.Y4.EXT.1.k2 |
| `times_after_adding` | Multiplies the future age instead of today's age | MA.Y4.EXT.1.k2 |
| `gap_not_shared` | Takes the difference off the total but forgets to halve what is left | MA.Y4.AS.3.k3 |
| `other_number` | Finds the right pair but gives the wrong one of the two | MA.Y4.AS.3.k3 |
| `guessed_start` | Always starts the unit again, even when it isn't finished | MA.Y4.EXT.2.k1 |
| `position_miscounted` | Counts one place too far or too few when finding a shape by its number | MA.Y4.EXT.2.k1 |
| `same_jump_again` | Adds the last jump again when the jumps are growing | MA.Y4.EXT.2.k2 |
| `multiplied_first_step` | Multiplies the first step instead of adding the same amount each time | MA.Y4.EXT.2.k2 |
| `next_step_only` | Stops at the next step when asked for a later one | MA.Y4.EXT.2.k2 |
| `equals_must_be_last` | Thinks an equation must end with '= answer', so doesn't accept 7 = n + 2 | MA.Y4.EXT.4.k1 |
| `letter_means_equation` | Thinks anything with a letter in it is an equation | MA.Y4.EXT.4.k1 |
| `same_operation_again` | Uses the same operation again instead of undoing it (n − 6 = 10, so 10 − 6 = 4) | MA.Y4.EXT.4.k2 |
| `words_in_order` | Writes the symbols in the order of the words (6 less than x as 6 − x) | MA.Y4.EXT.4.k3 |
| `times_for_plus` | Mixes up 4n (4 times n) and n + 4 (4 more than n) | MA.Y4.EXT.4.k3 |
| `tested_one_pair` | Finds a rule that works for the first pair and doesn't test it on the others | MA.Y4.EXT.4.k4 |
| `part_to_part` | Compares shaded parts with unshaded parts instead of with all the parts (3 shaded, 5 not → 3/5) | MA.Y4.EXT.6.k1 |
| `top_unchanged` | Keeps the same top number when the parts get smaller | MA.Y4.EXT.6.k1 |
| `counted_marks` | Counts the marks on a number line, including 0, instead of the gaps | MA.Y4.EXT.6.k1 |
| `counted_all_marks` | Counts all the marks on the line, including both ends, for the bottom number | MA.Y4.EXT.6.k1 |
| `symbol_reversed` | Knows which number is bigger but writes the < or > sign the wrong way round | MA.Y4.EXT.7.k1 |
| `unit_wrong_kind` | Chooses a unit for a different kind of measure, such as pounds for length | MA.Y4.EXT.8.k1 |
| `metric_ten` | Thinks every unit swaps at 10, as if imperial units were metric | MA.Y4.EXT.8.k2 |
| `multiplied_not_divided` | Multiplies when changing to a bigger unit instead of dividing | MA.Y4.EXT.8.k2 |
| `bigger_number_more` | Compares the numbers and ignores the different units | MA.Y4.EXT.8.k2 |
| `area_as_volume` | Thinks a flat shape has volume because it is big or has area | MA.Y4.EXT.9.k1 |
| `only_boxes_have_volume` | Thinks only boxes have volume, so not balls, cones or cylinders | MA.Y4.EXT.9.k1 |
| `hidden_cubes_missed` | Counts only the cubes you can see in the picture | MA.Y4.EXT.9.k2 |
| `front_face_only` | Counts only the cubes on the front | MA.Y4.EXT.9.k2 |
| `one_layer_only` | Finds one layer and forgets to multiply by the number of layers | MA.Y4.EXT.9.k2 |
| `added_dimensions` | Adds the numbers of rows, cubes and layers instead of multiplying | MA.Y4.EXT.9.k2 |
| `likely_as_certain` | Calls an outcome that will probably happen 'certain' | MA.Y4.EXT.10.k1 |
| `stopped_at_total` | Finds the total but doesn't divide to get the mean | MA.Y4.EXT.10.k2 |
| `mean_range_swapped` | Mixes up the mean (fair share) and the range (biggest take away smallest) | MA.Y4.EXT.10.k2 |
| `first_and_last` | Uses the first and last numbers for the range instead of the biggest and smallest | MA.Y4.EXT.10.k2 |
| `tallest_as_mean` | Gives the biggest value as the mean | MA.Y4.EXT.10.k2 |

## Y5

Added by the Y5 coordinator (wave B) from authors' proposals; each checked against the registry for an existing meaning first.

| id | meaning | first pack |
|---|---|---|
| `place_named_from_left` | Names places counting digits from the left, as if the first digit were the ones (says the 7 in 4,372,615 is in the hundreds place because it is the third digit) | MA.Y5.NPV.1.k1 |
| `gave_place_digit` | Gives only the digit in one column when asked how many thousands (or hundreds, or ten thousands) make a number, forgetting the ones inside the bigger places (says 45,000 is 5 thousands, not 45) | MA.Y5.NPV.1.k3 |
| `thousands_zeros_missing` | Writes too few digits after the thousands, leaving out the zeros that hold the hundreds or tens (forty-five thousand and six → 4506 or 456) | MA.Y5.NPV.1.k4 |
| `parts_as_wholes` | Gives the number of parts in one whole (the denominator) as the number of wholes a fraction makes (12/4 → 4 instead of 3) | MA.Y5.F.2.k4 |
| `not_simplest` | Divides the numerator and denominator by a common factor that isn't the biggest, so the fraction is equal but not in its simplest form (8/12 → 4/6) | MA.Y5.F.2.k5 |
| `whole_dropped` | Leaves out the whole-number part of a mixed number when reading, converting or calculating (reads 2 3/4 as 3/4; 11/4 → 3/4; 2 3/10 → 30/100) | MA.Y5.F.2.k6 |
| `ends_in_digit` | Thinks a number is a multiple of n because it ends in the same digit as n, for tables other than 3 (says 46 is a multiple of 6, or 27 is a multiple of 7); the 3s case is `ends_in_three` | MA.Y5.MD.1.k1 |
| `factor_multiple_swapped` | Mixes up factors and multiples (says 4 is a multiple of 12, when 4 is a factor of 12) | MA.Y5.MD.1.k1 |
| `one_and_itself_missed` | Forgets that 1 and the number itself are factors (lists the factors of 18 as 2, 3, 6 and 9, or says 1 is not a factor of 24) | MA.Y5.MD.1.k2 |
| `pairs_counted_twice` | Counts a factor pair and the same pair turned round as two pairs (says 20 has 6 factor pairs, counting 4 × 5 and 5 × 4) | MA.Y5.MD.1.k3 |
| `factor_of_one_only` | Gives a factor of only one of two numbers as their highest common factor (says the HCF of 8 and 12 is 8) | MA.Y5.MD.1.k4 |
| `common_multiple_for_factor` | Gives a common multiple when asked for a common factor (says the HCF of 8 and 12 is 24) | MA.Y5.MD.1.k4 |
| `even_so_divisible` | Thinks an even number always divides by 4 or by 6, checking only that it is even (says 134 is divisible by 4, or 50 by 6) | MA.Y5.MD.1.k5 |
| `nine_test_used_three` | Calls a number divisible by 9 when its digit total is a multiple of 3 but not of 9 (says 156 divides by 9 because 1 + 5 + 6 = 12) | MA.Y5.MD.1.k5 |
| `parity_sum_product_mixed` | Uses the adding rule for odd and even when multiplying, or the other way round (says 37 × 15 is even, as odd + odd is even) | MA.Y5.MD.1.k5 |
| `next_place_unchanged` | When a step makes ten in a place, writes 0 there but doesn't add 1 to the next place (1000 more than 39,500 → 30,500) | MA.Y5.NPV.2.k1 |
| `part_not_multiplied` | Splits a number into place-value parts, multiplies the first part, then adds the other parts on without multiplying them (2153 × 3 → 6000 + 153 = 6153) | MA.Y5.MD.4.k2 |
| `zero_inserted_not_moved` | Multiplies or divides a decimal by 10 or 100 by putting a zero in beside the decimal point instead of moving the digits (4.5 × 10 → 40.5; 6.3 ÷ 10 → 6.03) | MA.Y5.MD.7.k3 |
| `removed_every_zero` | Divides by 10, 100 or 1000 by crossing out zeros, including a zero inside the number that holds a place (3060 ÷ 10 → 36) | MA.Y5.MD.7.k2 |
| `all_shapes_one_whole` | Treats all the shapes in a picture as one whole, so counts the shaded parts out of every part (two circles in quarters with 1 3/4 shaded read as 7/8) | MA.Y5.F.3.k1 |
| `improper_not_mixed` | Leaves the amount as an improper fraction, or takes out only some of the wholes, when the question asks for a mixed number (writes 7/4, or 1 7/4 for 2 3/4) | MA.Y5.F.3.k1 |
| `added_whole_to_numerator` | Turns a mixed number into an improper fraction by adding the whole number to the numerator instead of multiplying it by the denominator (2 3/4 → 5/4) | MA.Y5.F.3.k2 |
| `minus_sign_dropped` | Leaves off the minus sign, treating a number below zero as the same number above zero (reads −6 °C as 6, or puts −6 at 6 on a number line) | MA.Y5.NPV.3.k1 |
| `negative_compared_as_positive` | Compares negative numbers by their digits and ignores the minus sign (thinks −8 is greater, or warmer, than −3 because 8 > 3) | MA.Y5.NPV.3.k1 |
| `counted_up_below_zero` | Below zero, counts the marks the wrong way from a labelled number (reads the mark two below −5 as −3) | MA.Y5.NPV.3.k1 |
| `zero_skipped` | Leaves 0 out when counting through zero, so lands one step too far (counting back 5 from 2 → −4 instead of −3) | MA.Y5.NPV.3.k2 |
| `subtracted_across_zero` | Takes the smaller number from the larger when two temperatures are either side of zero, instead of adding the parts to and from 0 (from −4 °C to 7 °C → 3 degrees, not 11) | MA.Y5.NPV.3.k4 |
| `added_same_side` | Adds the two distances from zero when both temperatures are below zero, as if the change went through 0 (from −9 °C to −3 °C → 12 degrees, not 6) | MA.Y5.NPV.3.k4 |
| `known_fact_unchanged` | Gives the known fact's answer without changing it (knows 8 × 6 = 48, answers 48 for 8 × 12) | MA.Y5.MD.5.k3 |
| `divisor_split_by_adding` | Splits the divisor into two numbers that add to it, not multiply (96 ÷ 6 as 96 ÷ 2 ÷ 4) | MA.Y5.MD.5.k4 |
| `rounded_down_always_place` | Always keeps the lower number when rounding, even when the higher one is nearer (3,850 → 3,000) | MA.Y5.NPV.4.k1 |
| `digit_changed_by_one` | Changes the number by the difference of the digits, not by what those digits are worth | MA.Y5.NPV.5.k1 |
| `next_column_changed` | Changes the digit one place too far to the left | MA.Y5.NPV.5.k1 |
| `truncated_estimate` | Keeps only the leading digits instead of rounding to the nearest (5,870 + 3,240 ≈ 5,000 + 3,000) | MA.Y5.AS.3.k1 |
| `rounded_not_compatible` | Rounds to the nearest hundred when a nearby times table number would be easier to divide | MA.Y5.AS.3.k3 |
| `missed_a_step_number` | Uses the 'how many more' number as if it were the whole second amount | MA.Y5.AS.4.k3 |
| `subtracted_both` | Subtracts both numbers when one should be added | MA.Y5.AS.4.k3 |
| `doubled_not_squared` | Multiplies by 2 instead of by the number itself (6² → 12) | MA.Y5.MD.8.k1 |
| `multiplied_by_power` | Multiplies the number by the small raised number (3³ → 9) | MA.Y5.MD.8.k2 |
| `halved_not_rooted` | Halves a square number to find its side (36 → 18) | MA.Y5.MD.9.k1 |
| `factor_picked` | Picks a number that does share equally when asked for one that doesn't | MA.Y5.MD.9.k1 |
| `equals_means_answer` | Treats = as 'the answer comes next', so writes the value of one side in the space (7 × 4 = ? + 8 → 28) | MA.Y5.MD.10.k1 |
| `same_numbers_same_value` | Thinks two sides match because they use the same numbers, whatever the signs | MA.Y5.MD.10.k1 |
| `all_added` | Adds every number in the story instead of choosing the operation each step needs | MA.Y5.MD.10.k2 |
| `gave_remainder` | Gives the remainder as the answer to a grouping story | MA.Y5.MD.10.k3 |
| `used_extra_fact` | Uses a number from the story that the question doesn't need | MA.Y5.MD.10.k4 |
| `times_wrong_way` | Multiplies when the bigger amount is already given and it should divide | MA.Y5.MD.11.k1 |
| `difference_for_times` | Gives how many more instead of how many times as many | MA.Y5.MD.11.k1 |
| `fraction_swapped` | Divides by the numerator and multiplies by the denominator (2/5 of 30 → 75) | MA.Y5.MD.11.k2 |
| `rate_added` | Adds the extra number of items instead of the amount for each one (3 bags weigh 24 kg, so 5 bags weigh 26 kg) | MA.Y5.MD.11.k3 |
| `found_one_only` | Stops after finding the amount for one item | MA.Y5.MD.11.k3 |
| `compared_tops_only` | Orders fractions by their top numbers and ignores the bottom numbers | MA.Y5.F.1.k3 |
| `one_end_picked` | Picks a fraction equal to one of the ends when asked for one in between | MA.Y5.F.1.k4 |
| `wholes_and_left_swapped` | Swaps the whole ones and the parts left over | MA.Y5.F.5.k2 |
| `fraction_digits_as_decimal` | Writes the top and bottom numbers on each side of the point (3/4 → 3.4) | MA.Y5.F.6.k2 |
| `numerator_as_hundredths` | Uses the top number as hundredths without changing the bottom to 100 (3/4 → 0.03) | MA.Y5.F.6.k2 |
| `hundredths_for_tenths` | Writes one decimal place as hundredths (0.6 → 6/100) | MA.Y5.F.6.k3 |
| `too_few_places` | Writes thousandths with only two places (52/1000 → 0.52) | MA.Y5.F.6.k4 |
| `place_mixed_up` | Gives the digit from the place next to the one asked for | MA.Y5.F.6.k5 |
| `whole_part_repeated` | Gives all the decimal digits together instead of the one part asked for (0.84 = ?/10 + 4/100 → 84) | MA.Y5.F.6.k5 |
| `added_whole_not_part` | Changes the ones digit when asked for 0.1 more or less | MA.Y5.F.7.k2 |
| `numerator_as_tenths` | Uses the top number as tenths, whatever the bottom number is (4/5 → 0.4) | MA.Y5.F.9.k5 |
| `whole_not_exchanged` | Exchanges for tenths but forgets to take one from the ones (3 − 0.425 → 3.575) | MA.Y5.F.10.k2 |
| `rows_as_percent` | Counts full rows or parts of ten as single per cents (2 rows → 2%) | MA.Y5.F.11.k1 |
| `numerator_as_percent` | Uses the top number as the percentage (7/10 → 7%) | MA.Y5.F.11.k2 |
| `denominator_as_percent` | Uses the bottom number as the percentage (1/5 → 5%) | MA.Y5.F.11.k2 |
| `tenths_as_percent` | Reads the decimal digits as the percentage without thinking of hundredths (0.3 → 3%) | MA.Y5.F.11.k3 |
| `digits_as_percent` | Puts the digits of the fraction together to make the percentage (1/4 → 14%) | MA.Y5.F.12.k1 |
| `percent_as_denominator` | Puts the percentage on the bottom of the fraction (20% → 1/20) | MA.Y5.F.12.k1 |
| `equal_picked_wrongly` | Says a fraction and a percentage are equal without changing them to the same form | MA.Y5.F.12.k2 |
| `divided_by_percent` | Divides by the percentage number itself (20% of 60 → 60 ÷ 20) | MA.Y5.F.12.k3 |
| `percent_as_amount` | Gives the percentage number as the amount (40% of 30 → 40) | MA.Y5.F.12.k3 |
| `bigger_percent_wins` | Thinks the bigger percentage always gives the bigger amount, whatever it is a percentage of | MA.Y5.F.12.k3 |
| `decimal_as_small_units` | Reads the digits after the point as that many small units (3.4 km → 3004 m) | MA.Y5.M.1.k2 |
| `zero_place_missed` | Misses a 0 after the decimal point, so reads hundredths as tenths (2.05 l → 2500 ml) | MA.Y5.M.1.k4 |
| `split_wrong_place` | Splits the number after the wrong digit, using the wrong size for the bigger unit (2350 g → 23 kg 50 g) | MA.Y5.M.1.k5 |
| `added_the_rate` | Adds the matching amount once instead of multiplying (5 kg → 5 + 2.2 = 7.2 lb) | MA.Y5.M.2.k3 |
| `equivalents_reversed` | Thinks the smaller of two matching units is the bigger one (1 pound heavier than 1 kg) | MA.Y5.M.2.k3 |
| `doubled_one_side` | Doubles the length but adds the width only once (9 by 4 → 22) | MA.Y5.M.3.k1 |
| `scale_ignored` | Counts the squares on a plan but forgets how much each one is worth | MA.Y5.M.3.k2 |
| `known_sides_given` | Adds the sides it can see and gives that as the missing side | MA.Y5.M.3.k3 |
| `cost_by_area` | Uses the area to find a cost when the material goes round the edge | MA.Y5.M.3.k4 |
| `parts_left_out` | Counts only the whole squares and leaves out the part ones | MA.Y5.M.4.k1 |
| `length_unit_for_area` | Gives an area in a length unit such as cm instead of cm² | MA.Y5.M.4.k2 |
| `overlap_counted_twice` | Splits an L-shape but uses a full side for the second part, so one corner is counted twice | MA.Y5.M.4.k6 |
| `part_added_not_removed` | Adds the hole or gap instead of taking it away | MA.Y5.M.4.k6 |
| `back_row_missed` | Counts only the front row of a cube shape | MA.Y5.M.5.k2 |
| `counted_bottom_only` | Counts only the bottom layer | MA.Y5.M.5.k2 |
| `minutes_over_60` | Leaves more than 60 minutes in a time instead of changing 60 of them to an hour (3 h 75 min) | MA.Y5.M.6.k2 |
| `minutes_swapped_round` | Takes the smaller number of minutes from the bigger one, whichever way round they are (3 h 10 min − 1 h 25 min → 2 h 15 min) | MA.Y5.M.6.k2 |
| `hour_not_added` | Changes 60 minutes to an hour but forgets to add that hour on | MA.Y5.M.6.k2 |
| `one_part_missed` | Leaves out one of the times in the story | MA.Y5.M.6.k2 |
| `denominator_as_minutes` | Reads the bottom number of the fraction as the number of minutes (1/5 of an hour → 5 minutes) | MA.Y5.M.6.k3 |
| `hour_rounded_up` | Reads the hour the short hand is nearly at, not the one it has passed | MA.Y5.M.6.k5 |
| `decimal_parts_separate` | Multiplies or adds the parts after the point as if they were whole numbers (4 × 3.4 → 12.16) | MA.Y5.M.7.k2 |
| `added_the_whole` | Adds the whole and a part when the other part is missing | MA.Y5.M.7.k4 |
| `point_lost_in_answer` | Works with tenths as whole numbers and leaves out the decimal point at the end (3.2 ÷ 4 → 8) | MA.Y5.M.7.k4 |
| `spent_not_left` | Gives the amount spent instead of what is left | MA.Y5.M.7.k5 |
| `rounded_wrong_way` | Rounds down when it should round up, or up when it should round down | MA.Y5.M.7.k5 |
| `pence_ignored_in_change` | Takes away only the pounds and copies the pence into the change (£6 − £3.40 → £3.40) | MA.Y5.M.7.k5 |
| `zero_ignored` | Misses a 0 between the pounds and pence (reads £3.05 as £3.50) | MA.Y5.M.7.k5 |
| `ends_forgotten` | Counts the faces round a prism and forgets the two ends | MA.Y5.GS.1.k2 |
| `six_squares_is_cube` | Thinks any six joined squares fold into a cube | MA.Y5.GS.1.k3 |
| `reflex_missed` | Names the smaller angle between the lines when the bigger one is marked, or calls an angle over 180° obtuse | MA.Y5.GS.2.k1 |
| `estimate_wrong_side_of_90` | Gives an estimate over 90° for an angle that opens less than a right angle, or under 90° for a wider one | MA.Y5.GS.2.k2 |
| `half_turn_total` | Shares 180° instead of 360° to find part of a full turn | MA.Y5.GS.2.k3 |
| `denominator_as_degrees` | Uses the bottom number of the fraction as degrees (1/8 of a turn → 80°) | MA.Y5.GS.2.k3 |
| `wrong_scale` | Reads the other scale on a protractor (40° read as 140°) | MA.Y5.GS.3.k1 |
| `counted_back_marks` | Counts the small marks back from the next ten instead of on from the last one | MA.Y5.GS.3.k1 |
| `wrong_angle_total` | Uses 180° for a full turn, or 360° for a straight line | MA.Y5.GS.4a.k1 |
| `known_angles_given` | Adds the angles that are given and stops | MA.Y5.GS.4a.k1 |
| `right_angle_missed` | Leaves out the right angle, which has a small square and no number | MA.Y5.GS.4a.k1 |
| `line_is_100` | Thinks angles on a straight line make 100° | MA.Y5.GS.4b.k1 |
| `one_angle_missed` | Takes away only one of the angles it knows | MA.Y5.GS.4b.k1 |
| `quarter_turns_miscounted` | Counts one right angle too many or too few in a turn | MA.Y5.GS.4c.k1 |
| `turned_wrong_way` | Turns anticlockwise instead of clockwise | MA.Y5.GS.4c.k1 |
| `corner_is_180` | Uses 180° for the corner of a rectangle instead of 90° | MA.Y5.GS.5.k2 |
| `squares_and_rectangles_mixed` | Thinks things that are only true of squares are true of every rectangle | MA.Y5.GS.5.k2 |
| `found_length_only` | Finds the length and stops before the last step | MA.Y5.GS.5.k2 |
| `inside_corner_missed` | Misses a side beside a corner that points inwards | MA.Y5.GS.6.k1 |
| `turned_shape_is_irregular` | Thinks a regular shape stops being regular when it is turned | MA.Y5.GS.6.k2 |
| `moves_mixed_up` | Mixes up translation (slide), reflection (flip) and rotation (turn) | MA.Y5.GP.1.k1 |
| `size_changes_in_move` | Thinks a shape changes size or angles when it is moved | MA.Y5.GP.1.k2 |
| `rise_fall_swapped` | Mixes up where a graph goes up and where it goes down | MA.Y5.S.1.k1 |
| `repeat_left_out` | Leaves out a point because its value is the same as the one before | MA.Y5.S.1.k2 |
| `flat_means_stopped` | Reads a flat part of a graph as going down to nothing | MA.Y5.S.1.k2 |
| `wrong_column_read` | Reads the right row but the wrong column of a table | MA.Y5.S.2.k1 |
| `row_for_column` | Adds a row when the question is about a column, or a column when it is about a row | MA.Y5.S.2.k1 |
| `gave_total` | Gives the total instead of the missing part | MA.Y5.S.2.k1 |
| `known_parts_added` | Adds the parts it can see and stops | MA.Y5.S.2.k1 |
| `bundles_as_ones` | Counts each bundle of five tally marks as 1 | MA.Y5.S.2.k2 |
| `frequencies_added_only` | Adds the frequencies without multiplying by the value in each row | MA.Y5.S.2.k2 |
| `bus_already_gone` | Picks a bus or train that left before they arrived | MA.Y5.S.2.k3 |
| `wrong_leg_read` | Measures from the first stop instead of the stop where the trip starts | MA.Y5.S.2.k3 |
| `values_not_people` | Counts the numbers along the bottom instead of the dots | MA.Y5.EXT.1.k2 |
| `included_the_edge` | Counts the number itself when the question says more than or less than it | MA.Y5.EXT.1.k2 |
| `leaf_only` | Reads only the leaf and forgets the stem | MA.Y5.EXT.1.k3 |
| `stem_leaf_added` | Adds the stem and the leaf instead of reading tens and ones | MA.Y5.EXT.1.k3 |
| `stem_for_count` | Gives the stem number when asked how many leaves it has | MA.Y5.EXT.1.k3 |
| `stems_counted` | Counts the rows instead of the leaves | MA.Y5.EXT.1.k3 |
| `leaves_not_ordered` | Writes the leaves in the order of the list, not from smallest to biggest | MA.Y5.EXT.1.k3 |
| `whole_number_as_leaf` | Writes the whole number as a leaf instead of only the ones digit | MA.Y5.EXT.1.k3 |
| `slices_all_equal` | Thinks every slice of a pie chart is the same size | MA.Y5.EXT.1.k4 |
| `equal_share_of_slices` | Shares the total equally between the slices | MA.Y5.EXT.1.k4 |
| `slice_total_misread` | Mixes up half and a quarter of the circle | MA.Y5.EXT.1.k4 |
| `divided_by_denominator_only` | Finds one part and forgets to multiply by the top number | MA.Y5.EXT.1.k4 |
| `pie_for_everything` | Chooses a pie chart when the data does not show parts of one whole | MA.Y5.EXT.1.k5 |
| `line_for_groups` | Chooses a line graph for separate groups that do not change over time | MA.Y5.EXT.1.k5 |
| `bar_for_everything` | Chooses a bar chart for every kind of data | MA.Y5.EXT.1.k5 |
| `part_to_part_chance` | Compares one colour with the other, instead of with all the balls | MA.Y5.EXT.2.k1 |
| `other_outcome` | Gives the chance of the other result | MA.Y5.EXT.2.k1 |
| `number_as_ways` | Uses the number on the face as the number of ways to get it | MA.Y5.EXT.2.k1 |
| `group_size_for_prediction` | Gives the number of red balls instead of the number of picks | MA.Y5.EXT.2.k1 |
| `median_not_ordered` | Picks the middle number without putting the numbers in order | MA.Y5.EXT.2.k2 |
| `biggest_for_mode` | Gives the biggest number as the mode | MA.Y5.EXT.2.k2 |
| `first_gap_used` | Finds the rule from the first two numbers only | MA.Y5.EXT.3.k1 |
| `rule_added_instead` | Adds when the rule takes away | MA.Y5.EXT.3.k1 |
| `adds_the_multiplier` | Adds the number when the rule is to multiply by it | MA.Y5.EXT.3.k1 |
| `one_property_enough` | Checks one thing, such as being even, and thinks that is enough to be in the pattern | MA.Y5.EXT.3.k2 |
| `next_term_blamed` | Blames the number after the mistake, because the jump to it looks wrong | MA.Y5.EXT.3.k2 |
| `first_number_only` | Decides from the first number only and ignores the rule | MA.Y5.EXT.3.k2 |
| `one_jump_too_many` | Adds one jump too many, by counting the first one as a jump | MA.Y5.EXT.3.k3 |
| `times_the_place` | Multiplies the first number by how many there are | MA.Y5.EXT.3.k3 |
| `next_only` | Gives the next number instead of the one asked for | MA.Y5.EXT.3.k3 |
| `letter_as_digit` | Puts the number beside the other digit (5n with n = 3 becomes 53) | MA.Y5.EXT.4.k1 |
| `wrong_undo` | Uses adding or taking away to undo multiplying or dividing | MA.Y5.EXT.4.k2 |
| `wrong_story_operation` | Chooses the wrong operation for the story | MA.Y5.EXT.4.k2 |
| `one_pair_rule` | Finds a rule that works for the first pair and does not test the others | MA.Y5.EXT.4.k3 |
| `rule_half_done` | Does the multiplying but forgets the second part of the rule | MA.Y5.EXT.4.k3 |
| `put_in_wrong_way` | Uses the rule forwards when it needs to be undone | MA.Y5.EXT.4.k3 |
| `undo_half_done` | Undoes only one part of a two-part rule | MA.Y5.EXT.4.k3 |
| `wrong_direction_moved` | Adds for every move, even left or down | MA.Y5.EXT.5.k2 |
| `fourth_corner_above` | Puts the last corner straight above the first, even when the sides slant | MA.Y5.EXT.5.k3 |
| `line_names_mixed` | Mixes up line, line segment and ray | MA.Y5.EXT.6.k1 |
| `crossing_is_perpendicular` | Calls any two lines that cross perpendicular | MA.Y5.EXT.6.k1 |
| `parallel_perp_swapped` | Mixes up the words parallel and perpendicular | MA.Y5.EXT.6.k1 |
| `side_names_mixed` | Mixes up equilateral, isosceles and scalene | MA.Y5.EXT.6.k2 |
| `acute_by_two` | Calls a triangle acute-angled because two of its angles are acute | MA.Y5.EXT.6.k2 |
| `turned_not_congruent` | Thinks a shape is not congruent when it has been turned or flipped | MA.Y5.EXT.6.k3 |
| `same_look_congruent` | Thinks shapes are congruent when they look alike, even if the sizes differ | MA.Y5.EXT.6.k3 |
| `stretched_congruent` | Picks a shape that has been stretched or squashed | MA.Y5.EXT.6.k3 |
| `diagonals_as_mirrors` | Counts the diagonals of a rectangle as lines of symmetry | MA.Y5.EXT.6.k4 |
| `one_line_only` | Finds one line of symmetry and stops looking | MA.Y5.EXT.6.k4 |
| `doubled_lines` | Counts every line twice, once from each end | MA.Y5.EXT.6.k4 |
| `order_is_sides` | Thinks the order of rotational symmetry is always the number of sides | MA.Y5.EXT.6.k5 |
| `flipped_not_turned` | Reflects the shape instead of rotating it | MA.Y5.EXT.6.k5 |
| `one_move_only` | Does the first move and forgets the second | MA.Y5.EXT.6.k5 |
| `ratio_order_swapped` | Writes the two numbers of a ratio in the wrong order | MA.Y5.EXT.7.k1 |
| `part_to_whole_ratio` | Compares one part with the total instead of with the other part | MA.Y5.EXT.7.k1 |
| `added_same_ratio` | Adds the same amount to both numbers instead of multiplying both | MA.Y5.EXT.7.k1 |
| `ratio_part_only` | Gives the number from the ratio and forgets there are more groups | MA.Y5.EXT.7.k1 |
| `division_flipped` | Puts the number of shares on top and the amount on the bottom | MA.Y5.EXT.8.k1 |
| `one_whole_shared` | Shares only one whole when there are more | MA.Y5.EXT.8.k1 |
| `rounded_up_share` | Goes past the answer to the next whole number | MA.Y5.EXT.8.k1 |
| `cost_ignored` | Gives all the money taken and forgets what it cost | MA.Y5.EXT.9.k1 |
| `profit_on_one` | Finds the profit on one thing and stops | MA.Y5.EXT.9.k1 |
| `added_cost` | Adds the cost to the price instead of taking it away | MA.Y5.EXT.9.k1 |
| `one_of_each_cost` | Counts a price once when several were bought | MA.Y5.EXT.9.k1 |
| `biggest_payment_best` | Picks the plan with the bigger weekly amount without working out the totals | MA.Y5.EXT.9.k1 |
| `head_start_wins` | Picks the plan with money at the start without working out the totals | MA.Y5.EXT.9.k1 |
| `half_the_sum` | Halves the total and ignores the second clue | MA.Y5.EXT.10.k1 |
| `not_halved_after` | Takes off the extra but forgets to halve what is left | MA.Y5.EXT.10.k1 |
| `shared_by_times` | Divides by the number of times and forgets the smaller number is a part too | MA.Y5.EXT.10.k1 |

## Y6

Added by the Y6 coordinator (wave B) from authors' proposals; each checked against the registry for an existing meaning first.

| id | meaning | first pack |
|---|---|---|
| `decimal_place_too_high` | Puts a decimal digit one place too high, often by skipping a zero place, so it is worth ten times too much (calls the 3 in 2.035 "0.3", not 0.03; writes 3 + 4/10 + 5/1000 as 3.45; writes £8.40 ÷ 8 as £1.50, not £1.05) | MA.Y6.F.7.k1 |
| `digit_not_value` | Gives the digit itself instead of the value it has in its place (says the 7 in 3.471 is worth 7, not 0.07) | MA.Y6.F.7.k1 |
| `ths_dropped` | Names a decimal place with the whole-number word, dropping the "th" (says the 4 in 0.045 is in the hundreds place, not the hundredths) | MA.Y6.F.7.k1 |
| `hundredth_bigger_than_tenth` | Thinks a hundredth is bigger than a tenth because 100 is more than 10 (says it takes 0.1 hundredths, not 10, to make 1 tenth) | MA.Y6.F.7.k2 |
| `wrong_place_factor` | Uses 10 where two decimal places apart need 100 (or 100 where one place needs 10) when exchanging between places (says 3 tenths = 30 thousandths, not 300) | MA.Y6.F.7.k2 |
| `converted_wrong_way` | Divides where it should multiply when changing to a smaller place (says 4 tenths = 0.4 hundredths, not 40 hundredths) | MA.Y6.F.7.k2 |
| `added_zero` | Puts a zero on the end to multiply by 10, which leaves a decimal's value unchanged (2.5 × 10 → 2.50) | MA.Y6.F.7.k4 |
| `times_tenth_as_ten` | Treats × 0.1 as × 10, as if multiplying always makes a number bigger (4.5 × 0.1 → 45, not 0.45) | MA.Y6.F.7.k4 |
| `div_wrong_number_of_places` | Moves the digits the wrong number of places when dividing by 10, 100 or 1000 (36 ÷ 100 → 3.6, not 0.36) | MA.Y6.F.7.k5 |
| `longer_decimal_bigger` | Thinks a decimal with more digits after the point is bigger, comparing them like whole numbers (says 0.25 > 0.3 because 25 > 3) | MA.Y6.F.7.k6 |
| `zero_after_point_ignored` | Thinks a zero straight after the point changes nothing, so treats 2.05 as equal to 2.5 | MA.Y6.F.7.k6 |
| `decimal_point_misplaced` | Gets the digits right but puts the decimal point in the wrong place, so the answer is 10 or 100 times too big or too small (0.3 × 4 → 0.12; 4.37 × 6 → 262.2; 7 ÷ 4 → 17.5) | MA.Y6.F.8.k1 |
| `multiplying_makes_bigger` | Thinks multiplying always makes a number bigger, even by a decimal less than 1 (says 0.5 × 8 is more than 8) | MA.Y6.F.8.k5 |
| `truncated_not_rounded` | Drops the decimal part instead of rounding to the nearest whole number, even when it is 0.5 or more (estimates 4.7 × 6 as 4 × 6 = 24, not 5 × 6 = 30) | MA.Y6.F.8.k6 |
| `exact_not_estimate` | Works out the exact answer when asked for an estimate from rounded numbers (gives 28.2 for "round 4.7, then multiply by 6") | MA.Y6.F.8.k6 |
| `leftover_not_exchanged` | Shares each place on its own and drops what is left over instead of exchanging it into the next place (7.4 ÷ 2 → 3.2, not 3.7) | MA.Y6.F.9.k1 |
| `remainder_as_decimal` | Writes the remainder as the digits after the point (7 ÷ 4 = 1 r 3 written 1.3, not 1.75) | MA.Y6.F.9.k2 |
| `added_tops_and_bottoms` | Adds numerator to numerator and denominator to denominator when the denominators differ (1/2 + 1/3 → 2/5; 3/4 − 1/2 → 2/2) | MA.Y6.F.3.k4 |
| `renamed_one_fraction` | Renames one fraction over the common denominator but leaves the other's numerator as it was (2/3 + 1/4 → 8/12 + 1/12 = 9/12) | MA.Y6.F.3.k4 |
| `fraction_smaller_from_larger` | In mixed-number subtraction, takes the smaller fraction from the larger instead of exchanging a whole (3 1/4 − 1 3/4 → 2 2/4) | MA.Y6.F.3.k2 |
| `extra_whole_dropped` | Adds mixed numbers and the fraction parts make more than one whole, but the new whole is lost (1 3/4 + 2 2/4 → 3 1/4) | MA.Y6.F.3.k2 |
| `stopped_after_one_step` | In a two-step fraction story, gives the answer to one step only (5 m of rope, 1 1/2 m and 2 1/4 m used → 3 3/4 m, the amount used, instead of 1 1/4 m left) | MA.Y6.F.3.k7 |
| `added_known_part` | Finds a missing part by adding the known part to the total instead of subtracting (1/4 + ? = 5/8 → 7/8) | MA.Y6.F.3.k8 |
| `rounded_down_always` | Estimates by dropping the fraction parts instead of rounding each mixed number to the nearest whole (3 7/8 + 2 1/6 ≈ 5, not 6) | MA.Y6.F.3.k8 |
| `not_simplest_form` | Gives a correct fraction but not in its simplest form when the simplest form is asked for (2/3 × 3/4 → 6/12) | MA.Y6.F.4.k3 |
| `kept_denominator` | Multiplies the numerators but keeps the shared denominator, as when adding (2/5 × 3/5 → 6/5) | MA.Y6.F.4.k3 |
| `added_not_multiplied` | Adds the fractions when the question asks for a fraction of a fraction (1/2 of 1/3 → 5/6) | MA.Y6.F.4.k3 |
| `used_part_not_rest` | Multiplies by the part the story gives instead of the rest of the whole (3/4 is grass and the rest is flower beds; 1/2 of the beds → 3/8, not 1/8) | MA.Y6.F.4.k4 |
| `subtracted_for_missing_factor` | Finds a missing numerator or denominator in a multiplication by subtracting instead of dividing (2/3 × ?/5 = 8/15 → 6, from 8 − 2) | MA.Y6.F.4.k5 |
| `multiplied_top_and_bottom` | Multiplies both the numerator and the denominator by the whole number, which makes an equivalent fraction (2/5 × 3 → 6/15) | MA.Y6.F.4.k1 |
| `multiplied_denominator` | Multiplies the denominator instead of the numerator when multiplying by a whole number (2/5 × 3 → 2/15) | MA.Y6.F.4.k1 |
| `times_always_bigger` | Thinks multiplying always makes a number bigger, so expects 8 × 3/4 to be more than 8 | MA.Y6.F.4.k6 |
| `multiplied_by_numerator_only` | Multiplies by the numerator and ignores the denominator (24 × 3/4 → 72) | MA.Y6.F.4.k6 |
| `divided_denominator` | Divides the denominator by the whole number instead of multiplying it (1/4 ÷ 2 → 1/2), so the answer gets bigger | MA.Y6.F.5.k2 |
| `divided_top_and_bottom` | Divides both the numerator and the denominator by the whole number, which only makes an equivalent fraction (4/6 ÷ 2 → 2/3) | MA.Y6.F.5.k3 |
| `flipped_fraction_part_only` | Finds the reciprocal of a mixed number by flipping only the fraction part (2 1/3 → 2 3/1, or 3), instead of writing it as an improper fraction first | MA.Y6.F.5.k4 |
| `last_digit_test` | Uses only the last digit to test for 3, 4 or 9: thinks a number ending in 3, 6 or 9 divides by 3, or any even number divides by 4 (says 2184 doesn't divide by 3 because it ends in 4; picks 326 for 4) | MA.Y6.MD.5.k1 |
| `three_test_for_nine` | Uses the test for 3 when testing for 9: a digit sum in the 3 times table is taken as enough (picks 1236 as a multiple of 9 because 1 + 2 + 3 + 6 = 12) | MA.Y6.MD.5.k1 |
| `one_test_for_six` | Checks only one of the two tests for 6: picks an even number whose digit sum isn't a multiple of 3 (1234), or an odd multiple of 3 (1239) | MA.Y6.MD.5.k1 |
| `no_placeholder_zero` | In long multiplication, writes the tens row without its placeholder 0, so that row is worth ten times too little (34 × 26 → 204 + 68 = 272 instead of 884) | MA.Y6.MD.1.k3 |
| `tens_row_missing` | In long multiplication, multiplies by the ones digit only and leaves out the tens row (34 × 26 → 34 × 6 = 204) | MA.Y6.MD.1.k3 |
| `missed_cross_products` | Multiplies tens by tens and ones by ones only, leaving out the two cross parts of the grid (35 × 26 → 600 + 30 = 630 instead of 910) | MA.Y6.MD.1.k2 |
| `quotient_zero_dropped` | Leaves out a 0 in the answer of a division when a step doesn't divide, so the other digits slide into the wrong places (3672 ÷ 18 → 24 instead of 204; 1236 ÷ 12 → 13 instead of 103) | MA.Y6.MD.2.k3 |
| `remainder_too_big` | Stops a division step with a remainder as big as or bigger than the divisor, so that digit of the answer is too small (89 ÷ 12 → 6 r 17 instead of 7 r 5) | MA.Y6.MD.2.k2 |
| `chunk_tens_as_ones` | When dividing in chunks, adds a chunk of tens of groups as if it were ones (672 ÷ 16: 40 groups then 2 groups → 6 instead of 42) | MA.Y6.MD.2.k1 |
| `remainder_over_dividend` | Writes the remainder as a fraction of the number divided instead of the divisor (47 ÷ 12 = 3 r 11 → 3 11/47 instead of 3 11/12) | MA.Y6.MD.2.k4 |
| `rounded_down_not_up` | Gives the whole-number answer when the story needs one more group for the leftover (148 people, 12 seats in a minibus → 12 minibuses, leaving 4 people behind) | MA.Y6.MD.2.k5 |
| `rounded_up_not_down` | Counts the leftover as one more group when the story asks for full groups only (150 eggs in boxes of 12 → 13 full boxes instead of 12) | MA.Y6.MD.2.k5 |
| `gave_quotient_not_remainder` | Gives the number of groups when the story asks how many are left over (150 eggs in boxes of 12, how many eggs are left? → 12 instead of 6) | MA.Y6.MD.2.k5 |
| `zeros_miscounted` | Uses the times-table fact but ends with too many or too few zeros (400 × 30 → 1200; 500 × 40 → 2000, missing the 0 in 5 × 4 = 20; 48,000 ÷ 60 → 80) | MA.Y6.MD.4.k2 |
| `bigger_divisor_bigger` | Thinks dividing by a bigger number gives a bigger answer (says 360 ÷ 15 > 360 ÷ 12 because 15 > 12) | MA.Y6.MD.4.k6 |
| `adjusted_like_sum` | Thinks a product stays the same if you add to one number and take the same amount from the other, as with a sum (says 24 × 15 = 34 × 5) | MA.Y6.MD.4.k6 |
| `missed_factor_pair` | Misses a factor pair when listing factors, so the count is 2 short (lists 1 × 36, 2 × 18, 3 × 12, 6 × 6 and skips 4 × 9, so says 36 has 7 factors) | MA.Y6.MD.5.k2 |
| `square_root_counted_twice` | Counts the middle factor of a square number twice (6 × 6 counted as two factors, so says 36 has 10 factors) | MA.Y6.MD.5.k2 |
| `counted_pairs_not_factors` | Counts the factor pairs instead of the factors (24 has 4 pairs, so says it has 4 factors) | MA.Y6.MD.5.k2 |
| `factor_multiple_confused` | Mixes up factors and multiples (gives 36 as a factor of 18, or 3 as a multiple of 12) | MA.Y6.MD.5.k2 |
| `odd_means_prime` | Thinks an odd number must be prime (says 51 or 91 is prime, missing 3 × 17 and 7 × 13) | MA.Y6.MD.5.k3 |
| `one_is_prime` | Counts 1 as a prime number (1 has only one factor, so it is neither prime nor composite) | MA.Y6.MD.5.k3 |
| `two_not_prime` | Thinks 2 can't be prime because it is even (2 has exactly two factors, 1 and 2) | MA.Y6.MD.5.k3 |
| `stopped_at_composite` | Stops splitting before every factor is prime when writing a prime factorisation (72 = 8 × 9, or 60 = 4 × 3 × 5) | MA.Y6.MD.5.k4 |
| `dropped_repeated_prime` | Writes each prime factor once and drops the repeats (60 → 2 × 3 × 5, which only makes 30) | MA.Y6.MD.5.k4 |
| `lower_common_factor` | Gives a common factor that isn't the highest (says the HCF of 24 and 36 is 2 or 6, not 12) | MA.Y6.MD.5.k5 |
| `lcm_for_hcf` | Gives the lowest common multiple when asked for the highest common factor (says the HCF of 6 and 8 is 24) | MA.Y6.MD.5.k5 |
| `product_as_lcm` | Multiplies two numbers to get their lowest common multiple even when they share a factor (says the LCM of 6 and 8 is 48, not 24; uses 6 × 8 = 48 as the common denominator of 1/6 and 3/8) | MA.Y6.MD.5.k6 |
| `hcf_for_lcm` | Gives the highest common factor when asked for the lowest common multiple (says the LCM of 6 and 8 is 2) | MA.Y6.MD.5.k6 |
| `lcm_as_last_common` | Picks a later common multiple instead of the lowest one (from 12 and 24 in the overlap, gives 24 as the LCM of 3 and 4) | MA.Y6.MD.5.k6 |
| `placeholder_zeros_dropped` | Writes only the digits heard and leaves out the zeros that hold empty places (three million fifty thousand → 350,000) | MA.Y6.NPV.1.k2 |
| `later_digits_first` | Lets digits after the first difference decide (thinks 4,529,876 > 4,530,412 because of the 9 and 8) | MA.Y6.NPV.1.k3 |
| `always_rounded_up` | Always goes to the next multiple up, even when the one below is nearer (7,248,516 to the nearest million → 8,000,000) | MA.Y6.NPV.2.k1 |
| `rounded_wrong_place` | Rounds to a different place from the one asked (asked for the nearest million, rounds 7,248,516 to 7,200,000) | MA.Y6.NPV.2.k1 |
| `nine_rounded_no_exchange` | Rounding a 9 up, writes 0 but doesn't add 1 to the next place (6997 to the nearest ten → 6900; 3,962,000 to the nearest hundred thousand → 3,000,000) | MA.Y6.NPV.2.k1 |
| `wrong_sign` | Gives a number with the wrong sign: drops the negative sign or adds one where none belongs (reads −6 °C as 6 °C; 12 m below sea level → 12; 6 m above → −6) | MA.Y6.NPV.3.k1 |
| `negative_counted_wrong_way` | Counts from a label on the negative side in the wrong direction (reads the mark 3 to the right of −20 as −23, not −17; reads −14 °C as −6 °C) | MA.Y6.NPV.3.k1 |
| `negatives_by_size` | Ignores the negative sign and compares sizes, so thinks −8 is greater than −3, or −9 is greater than 4 | MA.Y6.NPV.3.k3 |
| `magnitudes_subtracted` | Finds a difference across zero by subtracting the numbers without their signs (from −3 °C to 5 °C → 2 degrees, not 8) | MA.Y6.NPV.3.k4 |
| `wrong_inverse` | Uses the wrong inverse to find a missing number: undoes a subtraction by subtracting again (? − 2500 = 4100 → 1600) | MA.Y6.AS.1.k4 |
| `not_checked_estimate` | Accepts an answer without checking it against an estimate (calls 412,760 a sensible total for 38,120 + 4987, when the estimate is about 43,000) | MA.Y6.AS.2.k3 |
| `left_to_right` | Works strictly left to right instead of doing × and ÷ before + and − (20 − 4 × 3 → 48; 2 + 3 × 4 → 20; says 4 + 6 × 3 = 30 is true) | MA.Y6.MD.6.k2 |
| `brackets_missing` | Leaves out brackets a story needs, so the × or ÷ happens first (writes 5 × 3 + 4 for 5 bags each holding 3 red and 4 blue; 18 + 6 ÷ 4 for sharing 18 + 6 between 4) | MA.Y6.MD.6.k1 |
| `brackets_ignored` | Ignores brackets and uses the usual order instead (5 × (6 − 2) → 28; 3 × (4 + 2) → 14) | MA.Y6.MD.6.k3 |
| `wrong_deciding_digit` | Looks at a digit further along instead of the one just after the rounding place | MA.Y6.NPV.4.k1 |
| `value_one_place_out` | Names the value one column too low or too high | MA.Y6.NPV.4.k1 |
| `added_wrong_place` | Adds a large amount one place too far to the right | MA.Y6.NPV.4.k1 |
| `wrong_place_taken` | Takes a number from a digit one place too high (3,000,000 − 40,000 → 2,600,000) | MA.Y6.AS.1.k1 |
| `forgot_exchange_digit` | Finds a missing digit without counting the ten exchanged from the ones column | MA.Y6.AS.1.k4 |
| `bigger_taken_bigger_left` | Thinks taking away a bigger number leaves a bigger answer (6000 − 1900 > 6000 − 1700) | MA.Y6.AS.1.k5 |
| `sum_hundred_over` | Picks two numbers whose sum is 100 out from the target | MA.Y6.AS.1.k5 |
| `grouped_subtraction` | Groups the numbers being taken away by subtracting them (5000 − 1200 − 800 → 5000 − 400) | MA.Y6.AS.1.k6 |
| `same_change_not_opposite` | Changes both numbers in a sum the same way to keep the total, instead of opposite ways | MA.Y6.AS.1.k6 |
| `zero_dropped` | Leaves off a zero when dividing with tens, so the answer is ten times too small (3600 ÷ 60 → 6) | MA.Y6.AS.2.k2 |
| `wrong_operation_group` | Mixes up multiplying and dividing with other operations in a story (1260 people in rows of 36 → 1260 × 36) | MA.Y6.MD.7.k1 |
| `multiplied_one_part` | Multiplies only the first part when every part should be multiplied (12 of each: 12 × 2 + 5 + 11) | MA.Y6.MD.7.k2 |
| `fact_already_given` | Picks a fact the story already gives when asked what is missing | MA.Y6.MD.7.k3 |
| `divided_all_by_first` | Divides the whole total by one kind's share, as if everything were that kind (28 legs ÷ 4 → 7 cows) | MA.Y6.MD.7.k3 |
| `subtracted_tops_and_bottoms` | Subtracts numerator from numerator and denominator from denominator (3/4 − 1/3 → 2/1) | MA.Y6.MD.7.k5 |
| `kept_one_denominator` | Multiplies the numerators but keeps one of the denominators (1/2 × 3/4 → 3/4) | MA.Y6.MD.7.k5 |
| `divided_wrong_part` | Multiplies the numerator when dividing a fraction by a whole number (3/5 ÷ 2 → 6/5) | MA.Y6.MD.7.k5 |
| `gave_part_not_rest` | Gives the part used instead of the part left | MA.Y6.MD.7.k5 |
| `quantity_ignored` | Uses the price of one item when several are bought | MA.Y6.MD.7.k6 |
| `discount_each` | Takes a single discount off every item instead of off the total | MA.Y6.MD.7.k6 |
| `bigger_numbers_not_equal` | Thinks fractions with much bigger numbers can't be equal (2/3 is not 18/27) | MA.Y6.F.1.k1 |
| `shared_factor_missed` | Misses a common factor other than 2, so calls 15/27 its simplest form | MA.Y6.F.1.k2 |
| `added_not_multiplied_bottoms` | Adds the two denominators to get a common one (1/4 and 1/6 → 10) | MA.Y6.F.1.k3 |
| `fits_one_only` | Picks a common denominator that fits only one of the fractions | MA.Y6.F.1.k3 |
| `fits_neither` | Picks a denominator that is a multiple of neither | MA.Y6.F.1.k3 |
| `multiplied_whole_by_top` | Multiplies the whole number by the numerator (3 2/5 → 6/5) | MA.Y6.F.2.k1 |
| `fractions_less_than_one` | Thinks every fraction is less than 1, even when the top is bigger than the bottom | MA.Y6.F.2.k2 |
| `mixed_always_bigger` | Thinks a mixed number is always greater than an improper fraction (1 1/4 > 7/4) | MA.Y6.F.2.k2 |
| `fraction_part_first` | Compares the fraction parts of mixed numbers before the whole numbers (1 7/8 > 2 1/3) | MA.Y6.F.2.k3 |
| `improper_seen_as_small` | Thinks an improper fraction is less than a mixed number because it shows no whole number | MA.Y6.F.2.k4 |
| `division_swapped` | Puts the number of shares on top and the amount shared on the bottom (3 ÷ 4 → 4/3) | MA.Y6.F.6.k1 |
| `whole_ignored` | Uses 1 on top whatever amount is shared (3 m cut in 4 → 1/4 m each) | MA.Y6.F.6.k1 |
| `dropped_remainder` | Leaves the remainder out when a decimal answer is asked for (7 ÷ 4 → 1) | MA.Y6.F.6.k2 |
| `division_swapped_decimal` | Divides the bigger number by the smaller one, whichever comes first (3 ÷ 8 → 2.67) | MA.Y6.F.6.k2 |
| `digits_as_fraction` | Uses the digits of a decimal as the top and bottom of a fraction (0.35 → 3/5) | MA.Y6.F.6.k5 |
| `parts_swapped_decimal` | Puts the ones and tenths the wrong way round | MA.Y6.F.9.k1 |
| `remainder_as_pence` | Writes the pounds left over as pence (£18 ÷ 4 = 4 r 2 → £4.02) | MA.Y6.F.9.k3 |
| `subtracted_not_shared` | Takes the number of people away in pounds instead of sharing | MA.Y6.F.9.k3 |
| `always_to_nearest` | Always rounds to the nearest, even when the story needs enough, or only full ones | MA.Y6.F.10.k3 |
| `fraction_guessed_greater` | Guesses that a fraction is greater than a percentage without changing it | MA.Y6.F.11.k3 |
| `decimal_guessed_greater` | Guesses that a decimal is greater than a fraction without changing them to the same form | MA.Y6.F.11.k4 |
| `ratio_as_fraction` | Turns the ratio 1 : 3 straight into the fraction 1/3, forgetting to count both parts in the whole | MA.Y6.RAT.1.k1 |
| `other_part_fraction` | Gives the fraction for the other part of the ratio | MA.Y6.RAT.1.k1 |
| `not_fully_simplified` | Stops simplifying before the ratio is in its simplest form | MA.Y6.RAT.1.k2 |
| `cost_of_all` | Gives the cost of the whole pack instead of the cost of one | MA.Y6.RAT.1.k4 |
| `cheaper_total_better` | Picks the pack with the lower total price without finding the price of one | MA.Y6.RAT.1.k4 |
| `bigger_pack_better` | Thinks the bigger pack is always better value | MA.Y6.RAT.1.k4 |
| `one_share_only` | Works out what one share is worth and stops there | MA.Y6.RAT.1.k5 |
| `other_part_of_ratio` | Gives the amount for the other side of the ratio | MA.Y6.RAT.1.k5 |
| `divided_by_own_part` | Divides the total by one side of the ratio instead of by all the parts | MA.Y6.RAT.1.k5 |
| `forgot_own_part` | Counts only the bigger side of the ratio as the total number of parts | MA.Y6.RAT.1.k5 |
| `part_not_total` | Finds one part of the ratio when the question asks for the total | MA.Y6.RAT.1.k5 |
| `divided_wrong_way` | Divides by the ratio number when it should multiply | MA.Y6.RAT.1.k5 |
| `same_gap_equal` | Thinks two ratios are equal because the gap between the numbers is the same | MA.Y6.RAT.1.k6 |
| `not_a_whole_scale` | Thinks two ratios can't be equal when one isn't a whole number of times the other | MA.Y6.RAT.1.k6 |
| `more_means_stronger` | Compares only one of the two amounts and ignores the other | MA.Y6.RAT.1.k6 |
| `forgot_five_percent` | Finds the tens of per cent but leaves out the extra 5% | MA.Y6.RAT.2.k1 |
| `ten_percent_only` | Finds 10% and stops there | MA.Y6.RAT.2.k1 |
| `discount_not_price` | Works out the percentage but forgets to take it away | MA.Y6.RAT.2.k2 |
| `percent_as_pounds` | Takes the percentage number away as if it were pounds (£40 with 25% off → £15) | MA.Y6.RAT.2.k2 |
| `price_went_up` | Adds the discount on instead of taking it off | MA.Y6.RAT.2.k2 |
| `percent_taken_as_number` | Takes away the percentage number itself instead of that percentage of the amount | MA.Y6.RAT.2.k2 |
| `percent_of_the_part` | Finds the percentage of the part when the whole is wanted | MA.Y6.RAT.2.k2 |
| `bigger_whole_wins` | Picks the percentage of the bigger number without working it out | MA.Y6.RAT.2.k3 |
| `bigger_count_wins` | Compares the counts without looking at what they are out of | MA.Y6.RAT.2.k3 |
| `subtracted_percents` | Takes one percentage from the other without finding the amounts | MA.Y6.RAT.2.k3 |
| `one_amount_only` | Finds the first amount and forgets to find the difference | MA.Y6.RAT.2.k3 |
| `same_name_similar` | Thinks two shapes are similar because they have the same number of sides, or the same name | MA.Y6.RAT.3.k1 |
| `turned_not_similar` | Thinks turning or flipping a shape stops it being similar or congruent | MA.Y6.RAT.3.k1 |
| `added_same_length` | Adds the same length to every side instead of multiplying | MA.Y6.RAT.3.k1 |
| `one_side_forgotten` | Scales some of the sides but not all of them | MA.Y6.RAT.3.k1 |
| `scale_factor_only` | Gives the scale factor instead of the length | MA.Y6.RAT.3.k2 |
| `scale_added` | Adds or takes away the scale instead of multiplying or dividing | MA.Y6.RAT.3.k2 |
| `scaled_wrong_way` | Multiplies by the scale when it should divide | MA.Y6.RAT.3.k2 |
| `difference_for_scale` | Gives how much longer a side is instead of how many times as long | MA.Y6.RAT.3.k2 |
| `divided_by_top` | Forgets to divide by the bottom, or divides by the top number instead | MA.Y6.RAT.4.k1 |
| `parts_swapped` | Puts the two parts of the bar the wrong way round | MA.Y6.RAT.4.k2 |
| `one_part_each` | Uses one part only, whatever the top of the fraction is | MA.Y6.RAT.4.k2 |
| `fraction_of_the_part` | Finds the fraction of the part that is known, instead of going back to the whole | MA.Y6.RAT.4.k2 |
| `multiplied_part_by_bottom` | Multiplies the known part by the bottom without finding one part first | MA.Y6.RAT.4.k2 |
| `whole_not_part` | Gives the whole amount when the question asks for one part of it | MA.Y6.RAT.4.k2 |
| `forgot_own_block` | Divides the total by the number of times and forgets the first person's own block | MA.Y6.RAT.4.k3 |
| `difference_all_blocks` | Divides the difference by all the blocks instead of only the extra ones | MA.Y6.RAT.4.k3 |
| `difference_as_answer` | Gives the difference as the answer | MA.Y6.RAT.4.k3 |
| `other_share` | Gives the other person's amount | MA.Y6.RAT.4.k3 |
| `shared_equally` | Shares equally when the shares are different sizes | MA.Y6.RAT.4.k3 |
| `total_not_part` | Gives the total when the question asks for one part of it | MA.Y6.RAT.1.k5 |
| `subtract_turned_round` | Writes a take away with the numbers the wrong way round (n take away 7 written as 7 − n) | MA.Y6.ALG.1.k1 |
| `wrong_sign_chosen` | Uses adding for a story that takes away, or taking away for one that adds | MA.Y6.ALG.1.k1 |
| `multiplied_everything` | Multiplies the extra amount as well as the letter | MA.Y6.ALG.1.k1 |
| `terms_joined` | Joins a letter term and a number into one term (3p + 20 → 23p) | MA.Y6.ALG.1.k1 |
| `bracket_missed` | Leaves out the brackets when the adding comes before the multiplying | MA.Y6.ALG.1.k1 |
| `letters_swapped` | Matches the numbers with the wrong letters | MA.Y6.ALG.1.k1 |
| `letters_side_by_side` | Adds when a number and a letter, or two letters, sit side by side | MA.Y6.ALG.1.k2 |
| `multiplied_first_only` | Multiplies only the first thing in the brackets | MA.Y6.ALG.1.k3 |
| `coefficients_multiplied` | Multiplies the numbers in front of the letters when they should be added | MA.Y6.ALG.1.k3 |
| `one_block_only` | Counts a number block once, however many there are | MA.Y6.ALG.1.k3 |
| `letter_dropped` | Drops the letter when taking lots of n away | MA.Y6.ALG.1.k3 |
| `next_place_used` | Works out the number after the one asked for | MA.Y6.ALG.2.k1 |
| `jumped_to_fourth` | Gives the next number in the pattern when a place is skipped | MA.Y6.ALG.2.k1 |
| `counted_gaps_not_jumps` | Divides by the number of missing numbers instead of the number of jumps | MA.Y6.ALG.2.k2 |
| `added_the_jump` | Adds the jump when the pattern is going down | MA.Y6.ALG.2.k2 |
| `direction_wrong` | Finds the right jump but says the wrong direction | MA.Y6.ALG.2.k2 |
| `whole_gap_as_jump` | Gives the whole distance instead of one jump | MA.Y6.ALG.2.k2 |
| `counted_ends` | Counts the numbers instead of the jumps between them | MA.Y6.ALG.2.k2 |
| `one_jump_too_few` | Makes one jump too few, by mixing up the start and the first jump | MA.Y6.ALG.2.k3 |
| `start_forgotten` | Works out the jumps but forgets the amount at the start | MA.Y6.ALG.2.k3 |
| `jump_as_multiple` | Thinks every number is a multiple of the jump, whatever the start is | MA.Y6.ALG.2.k4 |
| `multiple_missed` | Doesn't see that starting on a multiple and adding it keeps every number a multiple | MA.Y6.ALG.2.k4 |
| `shared_factor_enough` | Thinks a number is in the pattern because it seems to fit, without testing it | MA.Y6.ALG.2.k4 |
| `too_big_to_be_in` | Says no because the number is far along the pattern | MA.Y6.ALG.2.k4 |
| `last_gap_repeated` | Repeats the last jump when the jumps are changing | MA.Y6.ALG.2.k5 |
| `next_picture_only` | Gives the next picture instead of the one asked for | MA.Y6.ALG.2.k5 |
| `bottom_adds_two` | Adds to the bottom of the fraction when it doubles | MA.Y6.ALG.2.k5 |
| `share_before_taking` | Shares before taking the extra number off both sides | MA.Y6.ALG.3.k2 |
| `added_not_removed` | Adds the extra number instead of taking it off | MA.Y6.ALG.3.k2 |
| `added_when_unknown_taken` | Adds when the unknown is the number being taken away (30 − n = 18 → 48) | MA.Y6.ALG.3.k3 |
| `bracket_ignored` | Works from left to right and ignores the brackets in a formula | MA.Y6.ALG.1.k2 |
| `only_one_pair_fits` | Thinks a pair can't fit because another pair is already known to fit | MA.Y6.ALG.4.k1 |
| `tested_one_number` | Checks only one of the two numbers | MA.Y6.ALG.4.k1 |
| `coefficient_ignored` | Uses the letter's value once and ignores the number in front of it | MA.Y6.ALG.4.k2 |
| `added_the_known` | Adds the known number instead of taking it off the total | MA.Y6.ALG.4.k2 |
| `step_as_add` | Writes the step as an add (y goes up by 2 → y = x + 2) | MA.Y6.ALG.4.k3 |
| `multiplier_only` | Finds what to multiply by but leaves out the part to add or take away | MA.Y6.ALG.4.k3 |
| `parts_of_rule_swapped` | Puts the one-off amount with x and the repeated amount on its own | MA.Y6.ALG.4.k3 |
| `added_not_taken` | Adds the second number when the rule takes it away | MA.Y6.ALG.4.k4 |
| `added_for_product` | Finds pairs that add to the total when they should multiply to it | MA.Y6.ALG.5.k1 |
| `first_part_only` | Works out the first part and stops there | MA.Y6.ALG.5.k1 |
| `skipped_reversed_pairs` | Counts x = 1, y = 4 and x = 4, y = 1 as the same pair | MA.Y6.ALG.5.k2 |
| `forgot_zero` | Leaves out the pairs that use 0 | MA.Y6.ALG.5.k2 |
| `counted_impossible_ends` | Counts the pairs with 0 when both numbers must be at least 1 | MA.Y6.ALG.5.k2 |
| `added_choices` | Adds the numbers of choices when every one goes with every other one | MA.Y6.ALG.5.k2 |
| `counted_every_row` | Counts every number tried, even the ones that don't work | MA.Y6.ALG.5.k2 |
| `size_wrong_scale` | Chooses a number that is far too big or far too small for the thing | MA.Y6.M.1.k1 |
| `units_not_changed` | Works with the numbers as they are, although the units are different | MA.Y6.M.1.k2 |
| `one_day_only` | Takes one amount away when it happens several times | MA.Y6.M.1.k2 |
| `one_kind_only` | Works out one kind of thing and leaves out the other | MA.Y6.M.1.k2 |
| `one_of_each` | Adds one of each and ignores how many there are | MA.Y6.M.1.k2 |
| `last_change_missed` | Works out the total but doesn't change it to the unit asked for | MA.Y6.M.1.k2 |
| `bigger_unit_precise` | Thinks a bigger unit gives a more precise measurement | MA.Y6.M.1.k3 |
| `bigger_step_precise` | Chooses the scale with the bigger steps | MA.Y6.M.1.k3 |
| `short_number_precise` | Thinks a whole number is the most exact because it looks neat | MA.Y6.M.1.k3 |
| `past_24` | Keeps counting past 24 instead of starting again at 00 | MA.Y6.M.1.k4 |
| `wrong_stop_read` | Reads the time for a different stop or the whole journey | MA.Y6.M.1.k4 |
| `one_part_of_trip` | Counts only the first part of the journey | MA.Y6.M.1.k4 |
| `ten_times_out` | Moves the digits one place too many or too few | MA.Y6.M.2.k1 |
| `zero_place_dropped` | Leaves out a zero that holds a decimal place (3 kg 45 g → 3.45 kg) | MA.Y6.M.2.k2 |
| `used_not_left` | Gives the amount used when the question asks what is left | MA.Y6.M.2.k2 |
| `answer_in_other_unit` | Gives the right amount in a unit the question didn't ask for | MA.Y6.M.2.k4 |
| `one_piece_only` | Takes away one piece when there are several | MA.Y6.M.2.k4 |
| `extra_left_out` | Changes the big units but forgets to add the small ones | MA.Y6.M.2.k5 |
| `decimal_hour_as_minutes` | Reads the decimal part of an hour as minutes (2.5 hours → 2 hours 5 minutes) | MA.Y6.M.2.k6 |
| `lots_only` | Finds how many groups there are and stops | MA.Y6.M.3.k1 |
| `ratio_wrong_way` | Changes the wrong way, so miles come out more than km | MA.Y6.M.3.k1 |
| `last_step_missed` | Stops before the last step | MA.Y6.M.1.k2 |
| `area_perimeter_swapped` | Writes the area where the perimeter goes, and the perimeter where the area goes | MA.Y6.M.4.k1 |
| `hole_forgotten` | Gives the whole area and forgets to take away the hole | MA.Y6.M.4.k1 |
| `hole_edges_only` | Takes away the sides of the hole instead of its area | MA.Y6.M.4.k1 |
| `area_fixes_perimeter` | Thinks area and perimeter always change or stay the same together | MA.Y6.M.4.k2 |
| `perimeter_fixes_area` | Mixes up which of the two amounts is the same | MA.Y6.M.4.k2 |
| `less_area_less_perimeter` | Thinks a shape with less area must have a shorter edge | MA.Y6.M.4.k2 |
| `side_count_wrong` | Uses the wrong number of sides for the shape | MA.Y6.M.5.k1 |
| `side_added` | Adds the number of sides to the length of one side | MA.Y6.M.5.k1 |
| `one_missing_edge` | Finds one missing edge but forgets the other | MA.Y6.M.5.k1 |
| `area_squared` | Multiplies the base area by itself before using the height | MA.Y6.M.5.k4 |
| `height_left_out` | Gives the base area and forgets the height | MA.Y6.M.5.k4 |
| `slant_as_height` | Multiplies by the slanted side instead of the height straight up | MA.Y6.M.6.k1 |
| `halved_by_mistake` | Halves the area as if the shape was a triangle | MA.Y6.M.6.k2 |
| `halved_twice` | Halves the area two times | MA.Y6.M.6.k3 |
| `quartered` | Thinks the triangle is a quarter of the shape | MA.Y6.M.6.k3 |
| `halved_again` | Halves the triangle to find the rectangle, instead of doubling it | MA.Y6.M.6.k3 |
| `same_as_triangle` | Gives the triangle's own area for the rectangle | MA.Y6.M.6.k3 |
| `longest_side_used` | Uses the longest side instead of the two sides at the right angle | MA.Y6.M.6.k4 |
| `added_and_halved` | Adds the two sides and halves | MA.Y6.M.6.k4 |
| `base_too_long` | Measures the base past the end of the triangle to where the height lands | MA.Y6.M.6.k5 |
| `faces_counted` | Counts the squares on the outside instead of the cubes | MA.Y6.M.7.k1 |
| `whole_box_given` | Gives how many the full box holds instead of how many more are needed | MA.Y6.M.7.k1 |
| `divided_by_one` | Divides the volume by just one of the two edges it knows | MA.Y6.M.7.k3 |
| `one_way_only` | Counts how many fit along one edge but not the other | MA.Y6.M.7.k3 |
| `smaller_angle_given` | Gives the smaller angle when the reflex one is asked for | MA.Y6.GS.1.k1 |
| `line_not_turn` | Uses 180° where 360° is needed, or the other way round | MA.Y6.GS.1.k1 |
| `hundred_slip` | Makes a slip of 100 when taking away from 360 | MA.Y6.GS.1.k2 |
| `looks_right_shape` | Matches one of the clues but not all of them | MA.Y6.GS.1.k3 |
| `base_only` | Counts only the parts on one end or the base | MA.Y6.GS.2.k2 |
| `prism_for_pyramid` | Uses the prism rule for a pyramid, or the pyramid rule for a prism | MA.Y6.GS.2.k2 |
| `edges_given_back` | Gives the number of edges back | MA.Y6.GS.2.k2 |
| `neighbour_is_opposite` | Picks a face that ends up next to it, not opposite | MA.Y6.GS.2.k3 |
| `towers_as_columns` | Counts every tower instead of what shows from the front | MA.Y6.GS.2.k4 |
| `view_mirrored` | Picks the view the wrong way round, as in a mirror | MA.Y6.GS.2.k4 |
| `front_row_only` | Draws only the front row and forgets taller towers behind | MA.Y6.GS.2.k4 |
| `front_for_side` | Gives the front view for the side view | MA.Y6.GS.2.k4 |
| `heights_added` | Adds the towers that stand one behind the other | MA.Y6.GS.2.k4 |
| `small_angle_names_it` | Names a triangle acute because two of its angles are acute | MA.Y6.GS.3.k1 |
| `triangle_names_mixed` | Mixes up equilateral, isosceles and scalene | MA.Y6.GS.3.k1 |
| `total_360` | Uses 360° for the angles in a triangle | MA.Y6.GS.3.k2 |
| `quads_mixed` | Mixes up four-sided shapes that look alike | MA.Y6.GS.3.k3 |
| `total_180` | Uses 180° for a four-sided shape | MA.Y6.GS.3.k4 |
| `opposite_for_next` | Mixes up the angle opposite and the angle next to it in a parallelogram | MA.Y6.GS.3.k4 |
| `sides_as_triangles` | Uses one triangle for each side instead of two fewer | MA.Y6.GS.3.k5 |
| `one_too_few` | Takes away 1 from the number of sides instead of 2 | MA.Y6.GS.3.k5 |
| `stopped_at_sum` | Finds the total of the angles but doesn't share it | MA.Y6.GS.3.k5 |
| `turn_shared` | Shares 360° between the angles, whatever the shape | MA.Y6.GS.3.k5 |
| `tilt_hides_right_angle` | Misses a right angle because the lines are tilted | MA.Y6.GS.3.k7 |
| `copied_relation` | Thinks two lines perpendicular to the same line are perpendicular to each other | MA.Y6.GS.3.k7 |
| `first_word_only` | Uses only the first fact | MA.Y6.GS.3.k7 |
| `radius_diameter_same` | Mixes up the radius and the diameter | MA.Y6.GS.4.k1 |
| `one_tin_only` | Finds the width of one circle and stops | MA.Y6.GS.4.k1 |
| `other_side_named` | Names the angle on the other side of the lines, not the one marked | MA.Y6.GS.5.k1 |
| `near_border_rounded` | Treats an angle close to 90° or 180° as exactly that | MA.Y6.GS.5.k1 |
| `opposite_used` | Thinks every angle at a crossing is equal | MA.Y6.GS.5.k2 |
| `wrong_total` | Uses 360° where the angles make a straight line, or 180° for a full turn | MA.Y6.GS.5.k2 |
| `added_not_subtracted` | Adds the known part to the whole | MA.Y6.GS.5.k3 |
| `bigger_part_given` | Gives the bigger part for the smaller one | MA.Y6.GS.5.k3 |
| `right_angle_ignored` | Misses the square mark that shows a right angle | MA.Y6.GS.5.k4 |
| `line_for_corner` | Uses 180° when the angles make a right angle | MA.Y6.GS.5.k5 |
| `exchange_forgotten` | Takes the tens from 100 instead of 90 | MA.Y6.GS.5.k5 |
| `difference_from_total` | Takes the difference from the total and stops | MA.Y6.GS.5.k5 |
| `outside_as_inside` | Uses the angle outside the triangle as if it were inside | MA.Y6.GS.5.k6 |
| `first_step_only` | Finds the first missing angle and stops | MA.Y6.GS.5.k6 |
| `adjacent_used` | Gives the angle next to it for the one straight across | MA.Y6.GS.5.k2 |
| `quadrants_mixed` | Numbers the quadrants in the wrong order | MA.Y6.GP.1.k1 |
| `axis_in_a_quadrant` | Puts a point on an axis into a quadrant | MA.Y6.GP.1.k1 |
| `squares_not_scale` | Counts squares and doesn't read the scale | MA.Y6.GP.1.k2 |
| `coordinate_for_distance` | Gives a coordinate for the distance between two points | MA.Y6.GP.1.k2 |
| `minus_dropped` | Leaves out the minus sign for left or down | MA.Y6.GP.1.k3 |
| `signs_swapped` | Puts the minus sign on the wrong number | MA.Y6.GP.1.k4 |
| `lost_the_minus` | Ignores the minus signs when comparing numbers | MA.Y6.GP.1.k4 |
| `wrong_mirror_axis` | Reflects in the other axis | MA.Y6.GP.2.k1 |
| `both_signs_changed` | Changes the sign of both numbers for one reflection | MA.Y6.GP.2.k3 |
| `order_changed` | Does the moves in the wrong order | MA.Y6.GP.2.k4 |
| `opposite_moves_added` | Adds a move right and a move left together | MA.Y6.GP.2.k4 |
| `percent_as_number` | Reads a percentage as the number of people | MA.Y6.S.1.k1 |
| `part_of_part` | Finds a part of the number given, when that number is already the part | MA.Y6.S.1.k1 |
| `shared_by_groups` | Shares 360° equally between the groups, not the people | MA.Y6.S.1.k2 |
| `angle_as_number` | Reads the angle of a slice as the number of people | MA.Y6.S.1.k2 |
| `votes_as_degrees` | Uses the number of votes as the angle | MA.Y6.S.1.k2 |
| `change_for_value` | Gives how much it changed when asked for the value | MA.Y6.S.1.k3 |
| `highest_not_steepest` | Chooses the highest part of a line instead of the steepest | MA.Y6.S.1.k3 |
| `steep_flat_mixed` | Mixes up what a steep part and a flat part of a line mean | MA.Y6.S.1.k3 |
| `one_crossing_only` | Reads one time from the graph instead of the time between two | MA.Y6.S.1.k3 |
| `scale_too_small` | Chooses a scale step that needs far too many lines | MA.Y6.S.1.k4 |
| `scale_too_big` | Chooses a scale step so big that the graph is squashed | MA.Y6.S.1.k4 |
| `previous_value_given` | Gives the value before, not the one asked for | MA.Y6.S.1.k4 |
| `total_not_halved` | Adds the two values but does not halve | MA.Y6.S.1.k4 |
| `total_not_shared` | Adds the values and stops | MA.Y6.S.2.k1 |
| `middle_value_for_mean` | Gives the middle value of the list as the mean | MA.Y6.S.2.k1 |
| `wrong_count` | Divides by the wrong number of values | MA.Y6.S.2.k1 |
| `multiplied_for_mean` | Multiplies the total by how many there are | MA.Y6.S.2.k1 |
| `subtracted_for_mean` | Takes how many from the total instead of sharing | MA.Y6.S.2.k1 |
| `ignored_frequency` | Finds the mean of the labels and ignores how many times each one happened | MA.Y6.S.2.k2 |
| `mean_as_missing` | Gives the mean as the missing number | MA.Y6.S.2.k3 |
| `sum_of_known` | Gives the total of the known numbers | MA.Y6.S.2.k3 |
| `mean_of_mean` | Finds the mean of the old mean and the new number | MA.Y6.S.2.k3 |
| `divided_for_total` | Divides the mean when asked for the total | MA.Y6.S.2.k3 |
| `one_series_only` | Reads one colour and forgets the other bars | MA.Y6.EXT.1.k2 |
| `wrong_colour_bar` | Reads the bar of the other colour | MA.Y6.EXT.1.k2 |
| `dots_for_total` | Counts the dots when asked for the total of the values | MA.Y6.EXT.1.k3 |
| `labels_added` | Adds the numbers along the bottom | MA.Y6.EXT.1.k3 |
| `rows_counted` | Counts the rows of a frequency table instead of adding the frequencies | MA.Y6.EXT.1.k4 |
| `group_edge_missed` | Puts numbers at the edge of a group in the wrong place | MA.Y6.EXT.1.k4 |
| `one_row_too_many` | Includes the edge row when the question says fewer than | MA.Y6.EXT.1.k4 |
| `two_results_even_chance` | Thinks two possible results are always equally likely | MA.Y6.EXT.2.k1 |
| `result_not_scaled` | Repeats the first result without scaling it up | MA.Y6.EXT.2.k2 |
| `scale_only` | Gives how many times bigger the new number is | MA.Y6.EXT.2.k2 |
| `added_not_scaled` | Adds the extra tries instead of scaling | MA.Y6.EXT.2.k2 |
| `result_as_contents` | Gives the number of picks for the number in the bag | MA.Y6.EXT.2.k2 |
| `frequency_for_mode` | Gives how many times the mode happens, not the mode itself | MA.Y6.EXT.3.k1 |
| `biggest_for_range` | Gives the biggest number as the range | MA.Y6.EXT.3.k1 |
| `range_as_number` | Gives the range as one of the numbers | MA.Y6.EXT.3.k1 |
| `range_from_biggest` | Adds the range to the biggest known number | MA.Y6.EXT.3.k1 |
| `any_number_question` | Thinks every question with a number answer is statistical, or misses that answers will vary | MA.Y6.EXT.3.k2 |
| `biased_sample` | Picks a sample that leaves out whole groups | MA.Y6.EXT.3.k2 |
| `big_means_fair` | Thinks a big sample is always a fair one | MA.Y6.EXT.3.k2 |
| `order_for_angle` | Gives the order when asked for the angle | MA.Y6.EXT.4.k2 |
| `inside_angle_for_turn` | Gives the angle inside the shape for the angle of turn | MA.Y6.EXT.4.k2 |
| `angle_for_order` | Gives the angle when asked for the order | MA.Y6.EXT.4.k2 |
| `fold_and_turn_mixed` | Mixes up lines of symmetry and rotational symmetry | MA.Y6.EXT.4.k2 |
| `added_for_difference` | Adds when the question says take away | MA.Y6.EXT.5.k1 |
| `wrong_way_put_right` | Rounds the number, then puts it right in the wrong direction | MA.Y6.EXT.5.k1 |
| `near_whole_used` | Uses the rounded number and forgets to put it right | MA.Y6.EXT.5.k1 |
| `cost_not_change` | Gives the cost when asked for the change | MA.Y6.EXT.5.k2 |
| `one_item_only` | Uses only one of the two amounts | MA.Y6.EXT.5.k2 |
| `part_left_out` | Leaves out one part of the story | MA.Y6.EXT.5.k2 |
| `wrong_number_used` | Uses a number from the wrong part of the story | MA.Y6.EXT.5.k2 |
| `same_way_change` | Changes both numbers the same way to keep a total | MA.Y6.EXT.5.k3 |
| `total_in_gap` | Writes the total in the gap | MA.Y6.EXT.5.k3 |
| `over_under_ignored` | Looks at only one of the two numbers | MA.Y6.EXT.5.k3 |
| `near_means_equal` | Thinks a sum near a whole number is equal to it | MA.Y6.EXT.5.k3 |
| `clues_not_linked` | Doesn't join two clues to make a new fact | MA.Y6.EXT.6.k1 |
| `order_turned_round` | Puts the order back to front | MA.Y6.EXT.6.k1 |
| `behind_in_front_mixed` | Mixes up in front of and behind | MA.Y6.EXT.6.k1 |
| `clue_numbers_ordered` | Puts the last thing named at the wrong end without checking its size | MA.Y6.EXT.6.k1 |
| `overlap_left_out` | Leaves out the people in the overlap | MA.Y6.EXT.6.k2 |
| `overlap_included` | Includes the overlap when the question says just one | MA.Y6.EXT.6.k2 |
| `outside_forgotten` | Leaves out the people outside both circles | MA.Y6.EXT.6.k2 |
| `counted_twice` | Counts the people in the overlap twice | MA.Y6.EXT.6.k2 |
| `total_for_overlap` | Adds the two groups instead of finding the overlap | MA.Y6.EXT.6.k2 |
| `difference_for_overlap` | Takes one group from the other to find the overlap | MA.Y6.EXT.6.k2 |
| `credit_is_free` | Thinks paying by credit card or in parts costs nothing extra | MA.Y6.EXT.7.k1 |
| `payment_not_accepted` | Picks a way to pay that won't work there | MA.Y6.EXT.7.k1 |
| `credit_debit_mixed` | Mixes up a debit card and a credit card | MA.Y6.EXT.7.k1 |
| `total_not_extra` | Gives the total paid, not the extra | MA.Y6.EXT.7.k1 |
| `last_line_as_balance` | Reads the last amount as the balance | MA.Y6.EXT.7.k2 |
| `started_again_each_line` | Starts again from the first amount on every line | MA.Y6.EXT.7.k2 |
