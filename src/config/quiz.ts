import type { QuestionId } from "@/lib/types";

export type QuizOption = { value: string; label: string; hint?: string };
export type QuizQuestion = {
  id: QuestionId;
  kind: "single" | "multi" | "text";
  title: string;
  help?: string;
  min?: number;
  max?: number;
  options?: QuizOption[];
  optional?: boolean;
  /** Narrowing questions can remove clubs; the rest only change the order. */
  narrows?: boolean;
  accent: string; // text-safe on white, AA
  sprite: string; // public/sprites/quiz/<sprite>.png
  spriteAlt: string;
};

/** Order matters: the questions that slim the list the most come first. */
export const QUIZ: QuizQuestion[] = [
  { id: "interests", kind: "multi", min: 1, max: 3, narrows: true, title: "What do you want to spend time on?", help: "Pick up to three.", accent: "#0b57a4", sprite: "campanile", spriteAlt: "Pixel art of a tall clock tower",
    options: [
      { value: "software", label: "Software" }, { value: "ai_data", label: "AI and data" }, { value: "product", label: "Product" }, { value: "design", label: "Design" },
      { value: "consulting", label: "Consulting" }, { value: "business_finance", label: "Business and finance" }, { value: "hardware_robotics", label: "Hardware and robotics" }, { value: "social_impact", label: "Social impact" } ] },
  { id: "size", kind: "single", narrows: true, title: "How big should the club be?", help: "Active members, not the mailing list.", accent: "#8a4b00", sprite: "booth", spriteAlt: "Pixel art of a tabling booth",
    options: [
      { value: "small", label: "Small", hint: "Under 30. Everyone knows you." }, { value: "medium", label: "Medium", hint: "30 to 80. A few circles." },
      { value: "large", label: "Large", hint: "Over 80. Always someone new." }, { value: "any", label: "Any size" } ] },
  { id: "hours", kind: "single", narrows: true, title: "How many hours a week can you give?", help: "Think of a week with a midterm in it.", accent: "#0f6b4f", sprite: "clock", spriteAlt: "Pixel art of an alarm clock",
    options: [ { value: "up_to_3", label: "Up to 3" }, { value: "up_to_6", label: "Up to 6" }, { value: "up_to_10", label: "Up to 10" }, { value: "over_10", label: "More than 10" } ] },
  { id: "applications", kind: "single", narrows: true, title: "Are you up for applications and interviews?", accent: "#9b2c5e", sprite: "gate", spriteAlt: "Pixel art of an ornate campus gate",
    options: [ { value: "yes", label: "Yes, bring it on" }, { value: "some", label: "A few, if they're worth it" }, { value: "open_only", label: "No, open clubs only" } ] },
  { id: "formats", kind: "multi", min: 1, max: 2, title: "What should a normal week look like?", help: "Pick up to two.", accent: "#5b3fa8", sprite: "laptop", spriteAlt: "Pixel art of an open laptop",
    options: [
      { value: "client_projects", label: "Projects for real clients" }, { value: "build_projects", label: "Building our own things" }, { value: "competitions", label: "Competitions and hackathons" },
      { value: "workshops", label: "Workshops and classes" }, { value: "speakers_networking", label: "Speakers and networking" }, { value: "community", label: "Mostly hanging out" } ] },
  { id: "room", kind: "single", title: "Which room would you walk into?", accent: "#a13a1f", sprite: "library", spriteAlt: "Pixel art of a grand library building",
    options: [
      { value: "polished", label: "Polished", hint: "Slides, blazers, sharp feedback" }, { value: "scrappy", label: "Scrappy", hint: "Whiteboards, late builds, snacks" },
      { value: "scholarly", label: "Scholarly", hint: "Papers, deep dives, good questions" }, { value: "family", label: "Family", hint: "Bigs, littles, inside jokes" } ] },
  { id: "gathering", kind: "single", title: "How do you like to get together?", accent: "#0a6673", sprite: "coffee", spriteAlt: "Pixel art of a steaming coffee cup",
    options: [ { value: "big_events", label: "Big events" }, { value: "small_hangouts", label: "Small hangouts" }, { value: "mostly_work", label: "Mostly the work" } ] },
  { id: "structure", kind: "single", title: "Structured or casual?", accent: "#3d5a00", sprite: "calendar", spriteAlt: "Pixel art of a wall calendar",
    options: [ { value: "structured", label: "Structured, with deadlines" }, { value: "casual", label: "Casual, come when you can" }, { value: "either", label: "Either works" } ] },
  { id: "role", kind: "single", title: "What do you want to do first?", accent: "#7a3b8f", sprite: "flag", spriteAlt: "Pixel art of a flag on a hill",
    options: [ { value: "lead", label: "Lead" }, { value: "contribute", label: "Contribute" }, { value: "learn", label: "Learn" } ] },
  { id: "experience", kind: "single", title: "Who do you want around you?", accent: "#1f5f8b", sprite: "sprout", spriteAlt: "Pixel art of a sprout in a pot",
    options: [ { value: "beginner", label: "People starting out, like me" }, { value: "experienced", label: "People ahead of me" }, { value: "either", label: "A mix" } ] },
  { id: "goals", kind: "multi", min: 2, max: 2, title: "What should you leave with?", help: "Pick two.", accent: "#8c5a00", sprite: "trophy", spriteAlt: "Pixel art of a trophy",
    options: [
      { value: "career", label: "Career growth" }, { value: "friends", label: "Close friends" }, { value: "social", label: "A social scene" },
      { value: "skills", label: "New skills" }, { value: "challenge", label: "Academic challenge" }, { value: "creative", label: "Creative work" } ] },
  { id: "year", kind: "single", title: "Where are you at Berkeley?", accent: "#0b57a4", sprite: "backpack", spriteAlt: "Pixel art of a backpack",
    options: [ { value: "first", label: "First year" }, { value: "second", label: "Second year" }, { value: "third", label: "Third year" }, { value: "fourth_plus", label: "Fourth year or more" }, { value: "transfer", label: "New transfer" }, { value: "grad", label: "Grad student" } ] },
  { id: "major", kind: "single", title: "What are you studying, or hoping to?", help: "This only counts a little.", accent: "#0f6b4f", sprite: "books", spriteAlt: "Pixel art of a stack of books",
    options: [
      { value: "eecs_cs", label: "EECS or CS" }, { value: "data_stats", label: "Data science or stats" }, { value: "engineering", label: "Other engineering" }, { value: "business_econ", label: "Business or economics" },
      { value: "design_arts", label: "Design or arts" }, { value: "natural_sciences", label: "Natural sciences" }, { value: "social_sciences_humanities", label: "Social sciences or humanities" }, { value: "undeclared", label: "Undeclared" } ] },
  { id: "wish", kind: "text", optional: true, title: "What do you wish you could try?", help: "Optional. We store this but don't use it to match you.", accent: "#9b2c5e", sprite: "star", spriteAlt: "Pixel art of a shooting star" },
];
