// CheckList.test.tsx
// Component tests: the skill list on the Attributes page, with its proficiency markers & bonuses
// (F2.1.1.4.1, F2.1.1.4.1.1, CT-06). Renders inside the real ViewCharacterProvider.
import { screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { makeCharacterResponse, makeClassRow, renderWithViewCharacter } from "@tests/test-utils/viewCharacterTestUtils";
import { useViewCharacterData } from "../ViewCharacterContext";
import { CheckList } from "./CheckList";


vi.mock("@/lib/frontend-supabase", () => ({
    default: { auth: { getSession: vi.fn(async () => ({ data: { session: null } })) } },
}));


//#region HELPERS

/**
 * A Bard 3 (proficiency bonus +2, with Jack of All Trades) with DEX 14 (+2) & CHA 16 (+3).
 * Proficient in Performance, Persuasion & Deception from the class, & Insight & Religion from Acolyte.
 * Expertise in Performance & Persuasion. Every other skill gets half proficiency.
 *
 * @param canEdit whether the viewer may edit the sheet.
 *
 * @returns the character response.
 */
function makeBard(canEdit = true) {
    return makeCharacterResponse({
        canEdit,
        bases: { dex: 14, cha: 16 },
        changes: {
            background_id: "acolyte",
            character_classes: [
                makeClassRow("bard", 3, {
                    character_class_proficiencies: [
                        { choice_group: 0, proficiency_id: "skill-performance" },
                        { choice_group: 0, proficiency_id: "skill-persuasion" },
                        { choice_group: 0, proficiency_id: "skill-deception" },
                    ],
                    character_class_expertise: [
                        { proficiency_id: "skill-performance" },
                        { proficiency_id: "skill-persuasion" },
                    ],
                }),
            ],
        },
    });
}

interface SkillListProps {
    showLegend?: boolean;
    showPassive?: boolean;
}

/** The skill list as the Attributes page shows it, reading the rows from context. */
function SkillList({ showLegend = false, showPassive = false }: SkillListProps) {
    const { derived } = useViewCharacterData();

    return <CheckList rows={derived.checkRows.skills} showLegend={showLegend} showPassive={showPassive} />;
}

/**
 * Finds a skill's row.
 *
 * @param name the skill's name, e.g. "Performance".
 *
 * @returns the row's list item.
 */
function getRow(name: string): HTMLElement {
    const row = screen.getByText(name, { selector: ".CheckName" }).closest("li");

    if (!row)
        throw new Error(`No row for ${name}`);

    return row;
}

/**
 * Reads a row's bonus text.
 *
 * @param name the skill's name.
 *
 * @returns e.g. "+7".
 */
function getBonus(name: string): string {
    return getRow(name).querySelector(".CheckBonus")?.textContent ?? "";
}

//#endregion



describe("CheckList (CT-06)", function () {

    describe("proficiency markers (F2.1.1.4.1.1)", function () {
        it("expertise: double check, adding double the proficiency bonus (CHA +3 + 4 = +7)", function () {
            renderWithViewCharacter(<SkillList />, makeBard());

            expect(within(getRow("Performance")).getByRole("img", { name: "Expertise" })).toHaveTextContent("✓✓");
            expect(getBonus("Performance")).toBe("+7");
        });

        it("proficient: check, adding the proficiency bonus (CHA +3 + 2 = +5)", function () {
            renderWithViewCharacter(<SkillList />, makeBard());

            expect(within(getRow("Deception")).getByRole("img", { name: "Proficient" })).toHaveTextContent("✓");
            expect(getBonus("Deception")).toBe("+5");
        });

        it("counts background skills as proficient (Acolyte: Insight, WIS +0 + 2 = +2)", function () {
            renderWithViewCharacter(<SkillList />, makeBard());

            expect(within(getRow("Insight")).getByRole("img", { name: "Proficient" })).toBeInTheDocument();
            expect(getBonus("Insight")).toBe("+2");
        });

        it("half: Jack of All Trades adds half the proficiency bonus (DEX +2 + 1 = +3)", function () {
            renderWithViewCharacter(<SkillList />, makeBard());

            expect(within(getRow("Acrobatics")).getByRole("img", { name: "Half proficiency" })).toBeInTheDocument();
            expect(getBonus("Acrobatics")).toBe("+3");
        });

        it("none: only the ability modifier, for a class without Jack of All Trades", function () {
            renderWithViewCharacter(<SkillList />, makeCharacterResponse({ bases: { dex: 14 } }));

            expect(within(getRow("Acrobatics")).getByRole("img", { name: "Not proficient" })).toBeInTheDocument();
            expect(getBonus("Acrobatics")).toBe("+2");
        });

        it("lists all 18 skills", function () {
            renderWithViewCharacter(<SkillList />, makeBard());

            expect(screen.getAllByRole("listitem")).toHaveLength(18);
        });
    });


    describe("passive scores & legend", function () {
        it("shows 10 + the bonus as the passive score (Perception: 10 + WIS +0 + 1 = 11)", function () {
            renderWithViewCharacter(<SkillList showPassive />, makeBard());

            expect(getRow("Perception").querySelector(".CheckPassive")).toHaveTextContent("11");
        });

        it("has no passive column unless asked", function () {
            renderWithViewCharacter(<SkillList />, makeBard());

            expect(getRow("Perception").querySelector(".CheckPassive")).toBeNull();
        });

        it("the legend names every marker", function () {
            renderWithViewCharacter(<SkillList showLegend />, makeBard());

            const legend = document.querySelector(".CheckLegend") as HTMLElement;

            expect(within(legend).getByRole("img", { name: "Not proficient" })).toBeInTheDocument();
            expect(within(legend).getByRole("img", { name: "Half proficiency" })).toBeInTheDocument();
            expect(within(legend).getByRole("img", { name: "Proficient" })).toBeInTheDocument();
            expect(within(legend).getByRole("img", { name: "Expertise" })).toBeInTheDocument();
        });

        it("says None for an empty list", function () {
            renderWithViewCharacter(<CheckList rows={[]} />, makeBard());

            expect(screen.getByText("None")).toBeInTheDocument();
        });
    });


    describe("choosing another ability (edit mode)", function () {
        it("each row's ability select starts on its default ability", function () {
            renderWithViewCharacter(<SkillList />, makeBard());

            expect(screen.getByRole("combobox", { name: "Ability for Performance" })).toHaveValue("cha");
        });

        it("picking another ability recalculates the bonus (Performance with DEX: +2 + 4 = +6)", async function () {
            renderWithViewCharacter(<SkillList />, makeBard());
            const select = screen.getByRole("combobox", { name: "Ability for Performance" });

            await userEvent.selectOptions(select, "dex");

            expect(getBonus("Performance")).toBe("+6");
            expect(select).toHaveAttribute("data-changed", "true");
            expect(select).toHaveAttribute("title", "Default: CHA");
        });

        it("picking the default again removes the change", async function () {
            renderWithViewCharacter(<SkillList />, makeBard());
            const select = screen.getByRole("combobox", { name: "Ability for Performance" });

            await userEvent.selectOptions(select, "dex");
            await userEvent.selectOptions(select, "cha");

            expect(getBonus("Performance")).toBe("+7");
            expect(select).toHaveAttribute("data-changed", "false");
        });

        it("only changes the row that was picked", async function () {
            renderWithViewCharacter(<SkillList />, makeBard());

            await userEvent.selectOptions(screen.getByRole("combobox", { name: "Ability for Performance" }), "dex");

            expect(getBonus("Persuasion")).toBe("+7");
        });
    });


    describe("read only", function () {
        it("shows the ability as text, with no select, for a viewer who can't edit", function () {
            renderWithViewCharacter(<SkillList />, makeBard(false));

            expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
            expect(getRow("Performance").querySelector(".CheckAbility")).toHaveTextContent("CHA");
        });

        it("still shows the same markers & bonuses", function () {
            renderWithViewCharacter(<SkillList />, makeBard(false));

            expect(getBonus("Performance")).toBe("+7");
            expect(getBonus("Acrobatics")).toBe("+3");
        });
    });
});
