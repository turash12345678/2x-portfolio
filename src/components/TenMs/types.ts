export type TenMsScreenId =
  | "loading"
  | "fullscreen-controls"
  | "fullscreen-clean"
  | "fullscreen-quiz"
  | "teacher-inbox"
  | "teacher-inbox-upload"
  | "discussion"
  | "discussion-input"
  | "quiz"
  | "quiz-popup"
  | "leave-alert"
  | "class-rating";

export type TenMsTab = "inbox" | "discussion" | "quiz";
export type VideoQuality = "1080p" | "720p" | "360p" | "Auto";

export interface ChatMessage {
  id: string;
  sender: "you" | "teacher";
  text: string;
  isAi?: boolean;
  attachmentLabel?: string;
}

export interface QuizItem {
  id: string;
  title: string;
  question: string;
  options: { key: "A" | "B" | "C" | "D"; label: string }[];
  correctKey: "A" | "B" | "C" | "D";
  selectedKey: "A" | "B" | "C" | "D" | null;
  status: "wrong" | "correct";
}

export interface ScreenPreset {
  id: TenMsScreenId;
  label: string;
  shortLabel: string;
  orientation: "portrait" | "landscape";
  figmaNodeId: string;
}

export const SCREEN_PRESETS: ScreenPreset[] = [
  { id: "loading", label: "Loading", shortLabel: "Loading", orientation: "landscape", figmaNodeId: "1057:5962" },
  { id: "fullscreen-controls", label: "Full Screen · Controls", shortLabel: "FS Controls", orientation: "landscape", figmaNodeId: "1057:5970" },
  { id: "fullscreen-clean", label: "Full Screen · Clean", shortLabel: "FS Clean", orientation: "landscape", figmaNodeId: "1057:6000" },
  { id: "teacher-inbox", label: "Teacher Inbox", shortLabel: "Inbox", orientation: "portrait", figmaNodeId: "1057:6061" },
  { id: "teacher-inbox-upload", label: "Teacher Inbox · Upload", shortLabel: "Upload", orientation: "portrait", figmaNodeId: "1057:6241" },
  { id: "discussion", label: "Class Discussion", shortLabel: "Discussion", orientation: "portrait", figmaNodeId: "1057:6082" },
  { id: "discussion-input", label: "Discussion · Input", shortLabel: "Keyboard", orientation: "portrait", figmaNodeId: "1057:6124" },
  { id: "quiz", label: "Quiz List", shortLabel: "Quiz List", orientation: "portrait", figmaNodeId: "1057:6114" },
  { id: "quiz-popup", label: "Quiz · Pop-up", shortLabel: "Quiz Sheet", orientation: "portrait", figmaNodeId: "1057:6102" },
  { id: "fullscreen-quiz", label: "Full Screen · Quiz", shortLabel: "FS Quiz", orientation: "landscape", figmaNodeId: "1057:6030" },
  { id: "leave-alert", label: "Leave Class · Alert", shortLabel: "Leave Alert", orientation: "portrait", figmaNodeId: "1057:6186" },
  { id: "class-rating", label: "Class Rating", shortLabel: "Rating", orientation: "portrait", figmaNodeId: "1190:1681" },
];

export const INITIAL_INBOX_MESSAGES: ChatMessage[] = [
  {
    id: "in-1",
    sender: "you",
    text: "Tell me about the leave class",
  },
  {
    id: "in-2",
    sender: "teacher",
    isAi: true,
    text: "If a student takes frequent leaves, it could impact their participation and rating in the course.",
  },
  {
    id: "in-3",
    sender: "you",
    text: "Oh, Ok Thanks for this....",
  },
];

export const INITIAL_DISCUSSION_MESSAGES: ChatMessage[] = [
  {
    id: "ds-1",
    sender: "you",
    text: "How is the josss !!",
  },
  {
    id: "ds-2",
    sender: "you",
    text: "Vaiya... Ektu side e jas...Screen Dekha jay na",
  },
  {
    id: "ds-3",
    sender: "you",
    text: "5 no. line ta bujhi nia, Abar bujhai den....",
  },
];

export const INITIAL_QUIZZES: QuizItem[] = [
  {
    id: "q1",
    title: "Quiz 1",
    question: "Present Indefinite Tense-এ Subject 3rd Person Singular হলে Verb-এর শেষে কী যুক্ত হয়?",
    options: [
      { key: "A", label: "A" },
      { key: "B", label: "B" },
      { key: "C", label: "C" },
      { key: "D", label: "D" },
    ],
    correctKey: "B",
    selectedKey: null,
    status: "wrong",
  },
  {
    id: "q2",
    title: "Quiz 1",
    question: "Ram ___ to school everyday.",
    options: [
      { key: "A", label: "A" },
      { key: "B", label: "B" },
      { key: "C", label: "C" },
      { key: "D", label: "D" },
    ],
    correctKey: "A",
    selectedKey: null,
    status: "wrong",
  },
  {
    id: "q3",
    title: "Quiz 1",
    question: "My friend ___ mobile phones for his business.",
    options: [
      { key: "A", label: "A" },
      { key: "B", label: "B" },
      { key: "C", label: "C" },
      { key: "D", label: "D" },
    ],
    correctKey: "C",
    selectedKey: null,
    status: "wrong",
  },
];

export function isLandscapeScreen(screen: TenMsScreenId): boolean {
  return (
    screen === "loading" ||
    screen === "fullscreen-controls" ||
    screen === "fullscreen-clean" ||
    screen === "fullscreen-quiz"
  );
}
