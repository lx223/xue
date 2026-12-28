// Scripted buddy lines. Picked by rules, filled from slots, spoken by TTS. No live model.
import type { Rng } from "../util/rng";

export type LineKey =
  | "greet_first"
  | "greet_back"
  | "review_intro"
  | "review_all"
  | "review_some"
  | "review_none"
  | "check_intro"
  | "check_known"
  | "practise_intro"
  | "quiz_intro"
  | "quiz_pass"
  | "quiz_fail_retry"
  | "quiz_fail_again"
  | "correct"
  | "correct_after_hint"
  | "near_miss"
  | "try_again"
  | "show_answer"
  | "reflect_ask"
  | "reflect_thanks"
  | "reward_progress"
  | "reward_reached"
  | "goodbye"
  | "all_done"
  | "placement_intro"
  | "placement_done"
  | "placement_skipped"
  | "again_done"
  | "practise_more_intro"
  | "journey_ready"
  | "story_ready"
  | "story_on"
  | "topic_intro"
  | "topic_all"
  | "topic_most"
  | "topic_some";

export type LineBank = Record<LineKey, string[]>;

export const BUDDY = {
  name: "Pip",
  description: "A small, round, curious creature who loves finding things out and sometimes gets muddled.",
};

export const LINES: LineBank = {
  greet_first: ["Hi {name}! I'm Pip. I love finding things out. Want to learn something with me?"],
  greet_back: ["Hi {name}! Last time you learnt {lastWin}. Ready for more?", "You're back, {name}! Yay! Remember {lastWin}? You were brilliant."],
  review_intro: ["First, let's see what you remember from before.", "Let's see what your brain kept safe, {name}! These are all things you've learnt."],
  review_all: ["You still remembered! Brilliant, {name}!", "It's all still in your brain. Well remembered, {name}!"],
  review_some: ["Good remembering, {name}! We'll have another go at {unitTitle} soon."],
  review_none: ["That was a bit wobbly. That's OK, {name}. We'll practise it again soon."],
  check_intro: ["Let me see what you already know. Have a go — it's fine if you're not sure!"],
  check_known: ["Wow, you already know this! Let's skip ahead."],
  practise_intro: ["Now let's practise together. I'll help if you get stuck."],
  quiz_intro: ["Your turn to show me! No help this time — you can do it."],
  quiz_pass: ["You did it! You really know {unitTitle} now."],
  quiz_fail_retry: ["That was tricky. Let me show you another way."],
  quiz_fail_again: ["We'll come back to this one another day. Learning takes time!"],
  // A few words: they fill the screen, and the child has just given the answer, so Pip doesn't repeat it.
  correct: ["Yes!", "Spot on!", "That's it!", "You got it!", "Brilliant!"],
  correct_after_hint: ["You worked it out!", "You did it!"],
  near_miss: ["So close! Check it one more time."],
  try_again: ["Not quite. Have another go!"],
  show_answer: ["Let's look together. {explain}"],
  reflect_ask: ["How did that feel?"],
  reflect_thanks: ["Thanks for telling me!"],
  reward_progress: ["{done} of {goal} things learnt for {reward}!"],
  reward_reached: ["You've learnt {goal} things! Time for {reward}! Go tell a grown-up!"],
  goodbye: ["Bye {name}! See you next time.", "That's all for today. See you soon, {name}!"],
  placement_intro: ["First, a quick warm-up so I know where to start, {name}. Just have a go — it's fine to get some wrong!"],
  placement_done: ["Thanks, {name}! Now I know what to teach you."],
  placement_skipped: ["No problem, {name}! Let's start learning."],
  again_done: ["Good practising, {name}! That keeps it fresh in your brain."],
  practise_more_intro: ["Let's practise “{title}”. I'll help if you get stuck."],
  journey_ready: ["That's every lesson on this journey, {name}! Now you're ready for the big finish: “{finale}”."],
  story_ready: ["You have everything we need, {name}! Now for the big finish: “{finale}”."],
  story_on: ["Look how much you've found, {name}! There's more to come."],
  topic_intro: ["Topic check! Here are {count} questions from “{topic}”, all mixed up. No hints this time. Show me what you know, {name}!"],
  topic_all: ["Every single one right! Brilliant, {name}!"],
  topic_most: ["Well done, {name}! You remembered lots of it."],
  topic_some: ["Thanks for having a go, {name}! Now I know what we can practise."],
  all_done: ["You've learnt everything I have so far, {name}! More is coming soon."],
};

/** Fill the slots. An answer that is a whole sentence keeps its own ending: "Yes! {answer}!" → "Yes! He jumped!" */
export function fill(template: string, vars: Record<string, string | number | undefined>): string {
  return template.replace(/\{(\w+)\}([.!]?)/g, (_, k: string, end: string) => {
    if (vars[k] === undefined) return `{${k}}${end}`;
    const text = String(vars[k]);
    if (!end) return text;
    return /[!?…]["”']?$/.test(text) ? text : text.replace(/\.$/, "") + end;
  });
}

export function line(bank: LineBank, key: LineKey, rng: Rng, vars: Record<string, string | number | undefined> = {}): string {
  return fill(rng.pick(bank[key]), vars);
}
