import type { AskField, House, Question } from "@/lib/rules/types";

export type ReviewHouse = Pick<House, "key" | "address" | "city" | "state" | "status" | "values" | "rowIds" | "questions">;
export type Ranges = Partial<Record<AskField, { low: number; high: number }>>;

/** Values we do not believe can still be used, but they must never look like the suggested answer. */
export const isDoubtful = ({ reason }: Question) => reason === "not_believable" || reason === "wrong_state";

export const isOpen = (house: Pick<House, "status" | "questions">) => house.status !== "rejected" && house.questions.length > 0;
