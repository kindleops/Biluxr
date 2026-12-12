import { expect, test } from "@playwright/test";
import { VIEWPORTS, expectAccessible, expectNoHorizontalOverflow, signInAs } from "./helpers";

const MEMBER_PAGES = [
  "/app",
  "/app/concierge",
  "/app/discover",
  "/app/journeys",
  "/app/access",
  "/app/value",
  "/app/membership",
  "/app/profile",
];

test.describe("access control", () => {
  test("signed-out visitors are sent to sign in", async ({ page, context }) => {
    await context.clearCookies();
    await page.goto("/app");
    await expect(page).toHaveURL(/\/login\?next=%2Fapp/);
    await page.goto("/command");
    await expect(page).toHaveURL(/\/login\?next=%2Fcommand/);
  });

  test("members cannot open Command", async ({ page, context }) => {
    await signInAs(context, page, "member");
    await page.goto("/command");
    await expect(page).toHaveURL(/\/app$/);
  });

  test("concierges cannot open the member app or admin configuration", async ({
    page,
    context,
  }) => {
    await signInAs(context, page, "concierge");
    await page.goto("/app");
    await expect(page).toHaveURL(/\/command$/);
    await page.goto("/command/settings");
    await expect(page).toHaveURL(/\/command$/);
  });
});

test.describe("member app", () => {
  for (const [name, viewport] of Object.entries(VIEWPORTS)) {
    test(`renders every section without overflow @ ${name}`, async ({ page, context }) => {
      await page.setViewportSize(viewport);
      await signInAs(context, page, "member");
      for (const path of MEMBER_PAGES) {
        await page.goto(path);
        await expect(page.locator("h1").first()).toBeVisible();
        await expectNoHorizontalOverflow(page);
      }
    });
  }

  test("member pages have no serious axe violations", async ({ page, context }) => {
    await signInAs(context, page, "member");
    for (const path of MEMBER_PAGES) {
      await page.goto(path);
      await expectAccessible(page);
    }
  });

  test("mobile navigation is reachable above the safe area", async ({ page, context }) => {
    await page.setViewportSize(VIEWPORTS["mobile-390"]);
    await signInAs(context, page, "member");
    const nav = page.getByRole("navigation", { name: "Member" }).last();
    await expect(nav).toBeVisible();
    await nav.getByRole("link", { name: "Journeys" }).click();
    await expect(page).toHaveURL(/\/app\/journeys$/);
  });
});

test.describe("the request loop: member → concierge → member", () => {
  const brief = `A quiet table for two at the chef's counter, ${Date.now()}`;

  test("member sends a request", async ({ page, context }) => {
    await signInAs(context, page, "member");
    await page.getByLabel(/What can we arrange/).fill(brief);
    await page.getByRole("button", { name: "Send to concierge" }).click();
    await expect(page).toHaveURL(/\/app\/concierge\/.+\?new=1/);
    await expect(page.getByText(/has it and will be in touch|Your concierge has it/)).toBeVisible();
    await expect(page.getByText("Received").first()).toBeVisible();
  });

  test("concierge reviews the AI reading and presents an option", async ({ page, context }) => {
    await signInAs(context, page, "concierge");
    await page
      .getByRole("link", { name: /A quiet table for two/ })
      .first()
      .click();
    await expect(page.getByRole("heading", { level: 1 })).toContainText("A quiet table for two");

    // The reading happens after the member's response is sent; reload until present.
    await expect(async () => {
      await page.reload();
      await expect(page.getByText(/Awaiting review/)).toBeVisible({ timeout: 1000 });
    }).toPass({ timeout: 15_000 });
    await expect(page.getByText("Demo heuristic (not a model)")).toBeVisible();

    await page.getByRole("button", { name: "Apply selected" }).click();
    await expect(page.getByText("Accepted", { exact: true })).toBeVisible();

    await page.getByRole("button", { name: "New option" }).click();
    const sheet = page.getByRole("dialog", { name: "New option" });
    await sheet.getByLabel("Title").fill("Counter seats, 8:30pm");
    await sheet
      .getByLabel("Why this")
      .fill("Two seats facing the pass. The chef will cook off-menu if you let us know tonight.");
    await sheet.getByLabel("Price").fill("640");
    await sheet.getByRole("button", { name: "Save option" }).click();
    await expect(page.getByText("Counter seats, 8:30pm").first()).toBeVisible();
    await expect(page.getByText("Options presented").first()).toBeVisible();

    await page.getByRole("radio", { name: "Internal note" }).click();
    await page
      .getByLabel("Internal note")
      .fill("Member prefers counter seating; confirmed with the restaurant by phone.");
    await page.getByRole("button", { name: "Add note" }).click();
    await expect(page.getByText("Member prefers counter seating")).toBeVisible();
  });

  test("member chooses the option; the app says it is being secured, not confirmed", async ({
    page,
    context,
  }) => {
    await signInAs(context, page, "member");
    await page.goto("/app/concierge");
    await page
      .getByRole("link", { name: /A quiet table for two/ })
      .first()
      .click();
    await expect(page.getByRole("heading", { name: "Counter seats, 8:30pm" })).toBeVisible();
    await expect(page.getByText("Member prefers counter seating")).toHaveCount(0);
    await page.getByRole("button", { name: "Choose this" }).click();
    await expect(page.getByText("Your choice is with your concierge")).toBeVisible();
    await page.reload();
    await expect(page.getByText("Securing your choice").first()).toBeVisible();
    await expect(page.getByText(/^Confirmed$/)).toHaveCount(0);
  });
});

test.describe("keyboard", () => {
  test("⌘K palette finds a member and opens their 360", async ({ page, context }) => {
    await signInAs(context, page, "concierge");
    await page.waitForLoadState("networkidle");
    await page.keyboard.press("Control+k");
    const palette = page.getByRole("dialog", { name: "Command palette" });
    await expect(palette).toBeVisible();
    await palette.getByRole("combobox").fill("Priya");
    await expect(palette.getByRole("option").first()).toHaveAttribute("aria-selected", "true");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/command\/members\/.+/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Priya Anand");
  });

  test("g-then-key jumps and j/k move through the queue", async ({ page, context }) => {
    await signInAs(context, page, "concierge");
    await page.waitForLoadState("networkidle");
    await page.keyboard.press("g");
    await page.keyboard.press("m");
    await expect(page).toHaveURL(/\/command\/members$/);
    await page.waitForLoadState("networkidle");
    await page.keyboard.press("g");
    await page.keyboard.press("q");
    await expect(page).toHaveURL(/\/command$/);
    await page.waitForLoadState("networkidle");
    // The URL can change before the queue renders; wait for rows before moving through them.
    const first = page.locator("[data-nav-row]").first();
    await expect(first).toBeVisible();
    await page.keyboard.press("j");
    await expect(first).toBeFocused();
    await page.keyboard.press("j");
    await expect(page.locator("[data-nav-row]").nth(1)).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/command\/requests\/.+/);
  });

  test("members can jump anywhere with the palette", async ({ page, context }) => {
    await signInAs(context, page, "member");
    await page.getByRole("button", { name: "Search" }).first().click();
    const palette = page.getByRole("dialog", { name: "Command palette" });
    await palette.getByRole("combobox").fill("Paris");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/app\/journeys\/.+/);
    await expect(page.getByRole("img", { name: /Route from Miami to Paris/ })).toBeVisible();
  });
});

test.describe("Command", () => {
  test("every section renders for an administrator", async ({ page, context }) => {
    await page.setViewportSize(VIEWPORTS["desktop-1440"]);
    await signInAs(context, page, "admin");
    for (const path of [
      "/command",
      "/command/members",
      "/command/applications",
      "/command/membership",
      "/command/providers",
      "/command/partnerships",
      "/command/partnerships/opportunities",
      "/command/partnerships/pipeline",
      "/command/partnerships/distribution",
      "/command/partnerships/direct",
      "/command/partnerships/strategic",
      "/command/partnerships/referrals",
      "/command/partnerships/outreach",
      "/command/partnerships/negotiations",
      "/command/partnerships/agreements",
      "/command/partnerships/integrations",
      "/command/partnerships/benefits",
      "/command/partnerships/coverage",
      "/command/partnerships/intelligence",
      "/command/partnerships/new",
      "/command/discovery",
      "/command/cohort",
      "/command/analytics",
      "/command/economics",
      "/command/activation",
      "/command/payments",
      "/command/partnerships/outreach/batches",
      "/command/partnerships/review",
      "/command/partnerships/distribution/fora",
      "/command/agents",
      "/command/settings",
    ]) {
      await page.goto(path);
      await expect(page.locator("h1").first()).toBeVisible();
      await expectNoHorizontalOverflow(page);
      await expectAccessible(page);
    }
  });

  test("Command is usable on a phone", async ({ page, context }) => {
    await page.setViewportSize(VIEWPORTS["mobile-390"]);
    await signInAs(context, page, "concierge");
    await expectNoHorizontalOverflow(page);
    // Content must span the screen beneath the header, not sit beside it.
    const main = await page.locator("main").boundingBox();
    expect(main?.x).toBe(0);
    expect(main?.width).toBeGreaterThan(VIEWPORTS["mobile-390"].width - 2);
    await page.getByRole("button", { name: "Menu" }).click();
    await page
      .getByRole("navigation", { name: "Command" })
      .getByRole("link", { name: "Members", exact: true })
      .click();
    await expect(page).toHaveURL(/\/command\/members$/);
  });
});

test.describe("membership", () => {
  test("member activates their credential; verification then confirms it without naming them", async ({
    page,
    context,
  }) => {
    await signInAs(context, page, "member");
    await page.goto("/app/membership");
    const activate = page.getByRole("button", { name: "Activate my card" });
    if (await activate.count()) {
      await page.getByLabel("Serial").fill("bx-0007-k4t9");
      await activate.click();
      await expect(page.getByText(/Active since/)).toBeVisible();
    }
    await page.goto("/verify?serial=BX-0007-K4T9");
    await expect(page.getByText("Current", { exact: true })).toBeVisible();
    await expect(page.getByText(/Founding member/)).toBeVisible();
    await expect(page.getByText("Elena")).toHaveCount(0);
  });

  test("concierge keeps private notes on an application", async ({ page, context }) => {
    await signInAs(context, page, "concierge");
    await page.goto("/command/applications");
    await page.locator('a[href^="/command/applications/"]').first().click();
    await page.waitForURL(/\/command\/applications\/.+/);
    const note = `Spoke briefly — ${Date.now()}`;
    await page.getByLabel("Note", { exact: true }).fill(note);
    await page.getByRole("button", { name: "Add note" }).click();
    await expect(page.getByText(note)).toBeVisible();
    await expectAccessible(page);
  });
});

test.describe("network", () => {
  test("a partner sees only their own engagements and can quote; Command stays closed", async ({
    page,
    context,
  }) => {
    await signInAs(context, page, "partner");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Northline Air Partners");
    await expect(page.getByText("Guest: A Biluxr member").first()).toBeVisible();
    // Other partners' work and member identity never appear.
    await expect(page.getByText(/SUV with two child seats/)).toHaveCount(0);
    await expect(page.getByText("Elena")).toHaveCount(0);
    await expectAccessible(page);
    const card = page.getByRole("listitem").filter({ hasText: "Aspen (ASE)" });
    await card.getByLabel("Quote (USD)").fill("18,500");
    await card.getByRole("button", { name: "Send quote" }).click();
    await expect(card.getByText(/Your quote \$18,500/)).toBeVisible();
    await expect(card.getByText("Quoted", { exact: true })).toBeVisible();
    await page.goto("/command");
    await expect(page).toHaveURL(/\/partner$/);
    await page.goto("/app");
    await expect(page).toHaveURL(/\/partner$/);
  });

  test("a stage needs its evidence; logging it unlocks the move", async ({ page, context }) => {
    await signInAs(context, page, "admin");
    await page.goto("/command/partnerships/opportunities?q=Stillwater");
    await page.getByRole("link", { name: "Stillwater Spa & Clinic" }).click();
    await page.waitForURL(/\/command\/partnerships\/[0-9a-f-]{36}/);
    await expect(page.getByText(/Log call, or meeting, or site visit first/)).toBeVisible();
    await page.getByRole("button", { name: "Discussion" }).click();
    await expect(page.getByRole("alert").filter({ hasText: /Log call/ })).toBeVisible();
    await page.getByLabel("What happened").selectOption("site_visit");
    await page.getByLabel("Summary").fill("Toured the clinic with the medical director.");
    await page.getByRole("button", { name: "Log", exact: true }).click();
    await expect(page.getByText("Toured the clinic with the medical director.")).toBeVisible();
    await page.getByRole("button", { name: "Discussion" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Discussion");
  });

  test("research relationships carry their sources and stop at researched", async ({
    page,
    context,
  }) => {
    await signInAs(context, page, "concierge");
    await page.goto("/command/partnerships/opportunities?kind=referral");
    await expect(page.getByText(/\d+ relationships?/).first()).toBeVisible();
    await page.goto("/command/partnerships/intelligence");
    await expect(page.getByText("From the research library")).toBeVisible();
    await expect(page.getByText(/Questions for counsel \(\d+\)/)).toBeVisible();
    await page.goto("/command/partnerships/coverage");
    await expect(page.getByText("Coverage by market and division")).toBeVisible();
  });

  test("outreach needs a second approver and founder authorization", async ({ page, context }) => {
    await signInAs(context, page, "concierge");
    await page.goto("/command/partnerships/opportunities?q=Ridgeline");
    await page.getByRole("link", { name: "Ridgeline Residences" }).click();
    await page.waitForURL(/\/command\/partnerships\/[0-9a-f-]{36}/);
    const record = page.url().split("?")[0]!;
    await page.goto(`${record}?tab=outreach`);
    await page.getByLabel("Business email").fill("partnerships@ridgeline.example");
    await page.getByLabel("Subject").fill("An introduction from Biluxr");
    await page.getByRole("button", { name: "Draft for approval" }).click();
    await expect(page.getByText("To partnerships@ridgeline.example")).toBeVisible();
    // The author cannot approve their own message.
    await expect(page.getByText("Waiting for a second person to approve.")).toBeVisible();
    await expect(page.getByRole("button", { name: /^Approve/ })).toHaveCount(0);

    await signInAs(context, page, "admin");
    await page.goto(`${record}?tab=outreach`);
    await page.getByRole("button", { name: "Approve", exact: true }).click();
    await expect(page.getByRole("button", { name: "Mark as sent" })).toBeVisible();
    await page.getByRole("button", { name: "Mark as sent" }).click();
    await expect(
      page.getByRole("alert").filter({ hasText: /not been authorized by the founder/ }),
    ).toBeVisible();
    await expect(page.getByText("Approved, not sent", { exact: true })).toBeVisible();
  });

  test("a benefit goes live only under a signed agreement, signed by an administrator", async ({
    page,
    context,
  }) => {
    await signInAs(context, page, "concierge");
    await page.goto("/command/partnerships/opportunities?q=Meridian");
    await page.getByRole("link", { name: "Meridian Yacht Charters" }).click();
    await page.waitForURL(/\/command\/partnerships\/[0-9a-f-]{36}/);
    const record = page.url().split("?")[0]!;
    await page.goto(`${record}?tab=agreements`);
    await page.getByLabel("Title", { exact: true }).first().fill("Meridian member charter terms");
    await page.getByRole("button", { name: "Draft agreement" }).click();
    await expect(page.getByText("Meridian member charter terms")).toBeVisible();
    await page.locator("#b-title").fill("Priority on weekend day charters");
    await page.locator("#b-desc").fill("Members are offered weekend slots before public release.");
    await page.locator("#b-redeem").fill("Ask your concierge; Meridian confirms the slot.");
    await page.locator("#b-evidence").fill("Agreement AGR-2026-E2E, clause 2");
    await page.getByRole("button", { name: "Draft benefit" }).click();
    await expect(page.getByText("Priority on weekend day charters")).toBeVisible();
    await page.getByRole("button", { name: "Activate" }).click();
    await expect(page.getByRole("alert").filter({ hasText: /signed/i })).toBeVisible();

    await page.getByRole("button", { name: "Legal review" }).click();
    await page.getByLabel("Legal review note").fill("Counsel reviewed the referral clause.");
    await page.getByRole("button", { name: "Ready for signature" }).click();
    await expect(page.getByText("An administrator records the signature.")).toBeVisible();

    await signInAs(context, page, "admin");
    await page.goto(`${record}?tab=agreements`);
    await page.getByLabel("Agreement reference").fill("AGR-2026-E2E");
    await page.getByLabel("Signed on").fill("2026-12-01");
    await page.getByLabel("Counterparty signatory").fill("A. Costa");
    await page.getByRole("button", { name: "Record signature" }).click();
    await expect(page.getByText(/AGR-2026-E2E/).first()).toBeVisible();
    await page.getByRole("button", { name: "Activate" }).click();
    await expect(page.getByRole("button", { name: "Suspend" })).toBeVisible();
  });

  test("an agent reads through its own token and proposes only for a person to approve", async ({
    page,
    context,
    request,
  }) => {
    await signInAs(context, page, "admin");
    await page.goto("/command/agents");
    await page.getByLabel("Name").fill("E2E research assistant");
    await page.getByLabel("Permission level").selectOption("propose");
    await page.getByLabel("Purpose").fill("Summarize the pipeline and suggest next steps.");
    await page.getByRole("checkbox", { name: /opportunities\.summary/ }).check();
    await page.getByRole("checkbox", { name: /relationship\.propose_next_step/ }).check();
    await page.getByRole("button", { name: "Create identity" }).click();
    await expect(page.getByText("E2E research assistant")).toBeVisible();
    await page.getByRole("button", { name: "Issue 30-day token" }).click();
    const message = page.getByText(/will not be shown again: bxa_/);
    await expect(message).toBeVisible();
    const token = /(bxa_[0-9a-f]{64})/.exec((await message.textContent()) ?? "")![1]!;

    const call = (tool: string, args: Record<string, unknown> = {}) =>
      request.post("/api/agent/v1", {
        headers: { authorization: `Bearer ${token}` },
        data: { tool, args },
      });
    // Off until an administrator enables the workforce.
    expect((await call("opportunities.summary")).status()).toBe(503);
    await page.getByRole("button", { name: "Enable agents" }).click();
    await expect(page.getByText("Agents enabled", { exact: true })).toBeVisible();

    const summary = await call("opportunities.summary");
    expect(summary.status()).toBe(200);
    const rows = (await summary.json()).data as { id: string; organization: string }[];
    const meridian = rows.find((r) => r.organization === "Meridian Yacht Charters")!;
    expect(JSON.stringify(rows)).not.toContain("@");
    expect((await call("members.list")).status()).toBe(403);
    const proposed = await call("relationship.propose_next_step", {
      prospect_id: meridian.id,
      next_step: "Ask for the weekend member-rate sheet",
    });
    expect((await proposed.json()).data.status).toBe("pending");

    await page.reload();
    await expect(page.getByText(/Ask for the weekend member-rate sheet/)).toBeVisible();
    await page.getByRole("button", { name: "Approve", exact: true }).click();
    await expect(page.getByText(/Waiting for a person · 0/)).toBeVisible();
    await page.getByRole("button", { name: "Disable all agents" }).click();
    await expect(page.getByText("Agents disabled", { exact: true })).toBeVisible();
    expect((await call("opportunities.summary")).status()).toBe(503);
  });

  test("drafts list their sources and send nothing", async ({ page, context }) => {
    await signInAs(context, page, "concierge");
    await page.goto("/command/partnerships/opportunities?q=Meridian");
    await page.getByRole("link", { name: "Meridian Yacht Charters" }).click();
    await page.getByRole("button", { name: "Draft follow-up" }).click();
    await expect(page.getByText(/Draft ready for review. Nothing has been sent./)).toBeVisible();
    await expect(page.getByText(/Based on \d+ facts/).first()).toBeVisible();
    await page.getByRole("button", { name: "Approve as edited" }).first().click();
    await expect(page.getByText("Approved", { exact: true }).first()).toBeVisible();
  });
});

test.describe("experience: plans, discovery, value, suggestions", () => {
  const brief = `Nice next Friday, a driver from the airport, ${Date.now()}`;

  test("a plan is approved step by step and confirmed only with a reference", async ({
    page,
    context,
  }) => {
    await signInAs(context, page, "member");
    await page.getByLabel(/What can we arrange/).fill(brief);
    await page.getByRole("button", { name: "Send to concierge" }).click();
    await expect(page).toHaveURL(/\/app\/concierge\/.+\?new=1/);
    const memberUrl = page.url().split("?")[0]!;
    await expect(page.getByTestId("member-plan")).toHaveCount(0);

    await signInAs(context, page, "concierge");
    await page.goto(`/command/requests/${memberUrl.split("/").pop()}`);
    const panel = page.getByTestId("plan-panel");
    const steps = panel.getByTestId("plan-step");
    await panel.getByText("Add a step").click();
    await panel.getByLabel("Kind").selectOption("aviation");
    await panel.getByLabel("Title").fill("Flight to Nice");
    await panel.getByRole("button", { name: "Add as proposal" }).click();
    await expect(steps).toHaveCount(1);
    await panel.getByLabel("Kind").selectOption("mobility");
    await panel.getByLabel("Title").fill("Driver from Nice airport");
    await panel.getByRole("checkbox", { name: "Flight to Nice" }).check();
    await panel.getByRole("button", { name: "Add as proposal" }).click();
    await expect(steps).toHaveCount(2);
    await expect(steps.getByText("After Flight to Nice")).toBeVisible();
    // A flight goes nowhere until its operating carrier is named and checked.
    const flightStep = steps.filter({ hasText: "Flight to Nice" }).first();
    await expect(flightStep.getByText(/verify the operating carrier/)).toBeVisible();
    await flightStep.getByLabel("Operating carrier").fill("Example Air Charter");
    await flightStep.getByLabel("Air carrier certificate").fill("EXAC123X");
    await flightStep.getByRole("checkbox", { name: /Checked against/ }).check();
    await flightStep.getByRole("button", { name: "Record verified operator" }).click();
    await expect(flightStep.getByText(/Operated by Example Air Charter/)).toBeVisible();
    for (let i = 0; i < 2; i++) {
      await panel.getByRole("button", { name: "Send for approval" }).first().click();
      await expect(steps.getByText("With the member")).toHaveCount(i + 1);
    }
    await expect(panel.getByRole("button", { name: "Mark requested" })).toHaveCount(0);

    await signInAs(context, page, "member");
    await page.goto(memberUrl);
    const plan = page.getByTestId("member-plan");
    const memberSteps = plan.getByTestId("member-plan-step");
    await expect(memberSteps).toHaveCount(2);
    await expect(memberSteps.getByText("Waiting for your approval")).toHaveCount(2);
    await plan.getByRole("button", { name: "Approve" }).first().click();
    await expect(memberSteps.getByText("Approved — being requested")).toBeVisible();
    await page.reload();
    await plan.getByRole("button", { name: "Ask for changes" }).click();
    await plan.getByLabel("What would you like changed?").fill("A larger car, please.");
    await plan.getByRole("button", { name: "Send to my concierge" }).click();
    await expect(memberSteps.getByText("Being revised by your concierge")).toBeVisible();

    await signInAs(context, page, "concierge");
    await page.goto(`/command/requests/${memberUrl.split("/").pop()}`);
    await expect(steps.getByText("Approved by the member")).toBeVisible();
    await panel.getByRole("button", { name: "Mark requested" }).click();
    await expect(steps.getByText("Requested from the provider")).toBeVisible();
    await panel.getByRole("button", { name: "Confirm" }).click();
    await expect(panel.getByRole("alert").filter({ hasText: /reference/ })).toBeVisible();
    await panel.getByLabel("Supplier reference").fill("OP-88412");
    await panel.getByRole("button", { name: "Confirm" }).click();
    await expect(steps.getByText(/ref OP-88412/)).toBeVisible();
    await panel.getByText(/Plan history/).click();
    await expect(panel.getByText(/A larger car, please/)).toBeVisible();

    // Cancelling the flight flags the driver, which depends on it.
    await panel.getByRole("button", { name: "Cancel step" }).first().click();
    await expect(steps.getByText(/Review needed: Flight to Nice was cancelled/)).toBeVisible();

    await signInAs(context, page, "member");
    await page.goto(memberUrl);
    await expect(
      plan.getByTestId("member-plan-step").getByText("Cancelled", { exact: true }),
    ).toBeVisible();
  });

  test("discovery says how firm each opportunity is, and nothing is bookable", async ({
    page,
    context,
  }) => {
    const title = `Private morning at the gallery ${Date.now()}`;
    await signInAs(context, page, "concierge");
    await page.goto("/command/discovery");
    await expect(page.getByLabel("How firm").locator("option[value=bookable]")).toHaveCount(0);
    await page.getByLabel("Title").fill(title);
    await page
      .getByLabel("Summary")
      .fill("Before opening hours, with the curator. Dates depend on the museum.");
    await page.getByLabel("How firm").selectOption("verified");
    await page.getByRole("button", { name: "Save as draft" }).click();
    await expect(
      page.getByRole("alert").filter({ hasText: /source, when it was checked/ }),
    ).toBeVisible();
    // A refused form starts again; fill it in once more.
    await page.getByLabel("Title").fill(title);
    await page
      .getByLabel("Summary")
      .fill("Before opening hours, with the curator. Dates depend on the museum.");
    await page.getByLabel("How firm").selectOption("editorial");
    await page.getByRole("button", { name: "Save as draft" }).click();
    await expect(page.getByTestId("curated-list").getByText(title)).toBeVisible();

    await signInAs(context, page, "member");
    await page.goto("/app/discover");
    await expect(page.getByText(title)).toHaveCount(0);

    await signInAs(context, page, "concierge");
    await page.goto("/command/discovery");
    await page
      .getByTestId("curated-list")
      .locator("li", { hasText: title })
      .getByRole("button", { name: "Publish" })
      .click();
    await expect(
      page.getByTestId("curated-list").locator("li", { hasText: title }).getByText("published"),
    ).toBeVisible();

    await signInAs(context, page, "member");
    await page.goto("/app/discover");
    const card = page.getByTestId("discover-list").locator("li", { hasText: title });
    await expect(card.getByTestId("availability-class")).toHaveText("Editorial");
    await card.getByRole("link", { name: "Ask your concierge →" }).click();
    await expect(page.getByLabel("New request")).toHaveValue(new RegExp(title));
  });

  test("member value is verified only with a document, and shown separately from estimates", async ({
    page,
    context,
  }) => {
    await signInAs(context, page, "concierge");
    await page.goto(`/command/members`);
    await page.locator('a[href^="/command/members/"]').first().click();
    await page.waitForURL(/\/command\/members\/[0-9a-f-]{36}/);
    const panel = page.getByTestId("value-panel");
    await panel.getByText("Record value").click();
    await panel.getByLabel("What the member received").fill("Resort credit, three nights");
    await panel.getByLabel("Amount").fill("300");
    await panel.getByLabel("Basis").selectOption("verified");
    await panel.getByRole("button", { name: "Record" }).click();
    await expect(panel.getByRole("alert").filter({ hasText: /document behind it/ })).toBeVisible();
    await panel.getByLabel("What the member received").fill("Resort credit, three nights");
    await panel.getByLabel("Amount").fill("300");
    await panel.getByLabel("Basis").selectOption("verified");
    await panel.getByLabel("Document", { exact: true }).fill("Folio 1182");
    await panel.getByRole("button", { name: "Record" }).click();
    await expect(panel.getByText("Recorded as verified value.")).toBeVisible();
    await expect(panel.getByText(/verified \(Folio 1182\)/)).toBeVisible();
  });

  test("members control suggestions; they are off until turned on", async ({ page, context }) => {
    await signInAs(context, page, "member");
    await page.goto("/app/discover");
    await expect(page.getByTestId("proactive-status")).toContainText("Suggestions are off");
    await page.goto("/app/profile#suggestions");
    const form = page.getByTestId("proactive-form");
    await expect(form.getByRole("checkbox", { name: /empty-leg/ })).toBeDisabled();
    await form.getByRole("checkbox", { name: /Bring me opportunities/ }).check();
    await form.getByRole("checkbox", { name: /empty-leg/ }).check();
    await form.getByRole("textbox", { name: "My airports" }).fill("mia, opf");
    await form.getByRole("button", { name: "Save" }).click();
    await expect(form.getByText(/within these limits/)).toBeVisible();
    await page.goto("/app/discover");
    await expect(page.getByTestId("proactive-status")).toContainText("empty-leg flights");
    await page.goto("/app/value");
    await expect(page.locator("h1")).toContainText("What Biluxr returned");
  });
});

test.describe("Phase V commercial activation", () => {
  test("the desk answers ten questions and economics shows the corrected break-even", async ({
    page,
    context,
  }) => {
    await signInAs(context, page, "admin");
    await page.goto("/command/activation");
    await expect(page.getByTestId("founder-next")).toBeVisible();
    const questions = page.getByTestId("decision-questions");
    for (const q of [
      "What can we do without spending money?",
      "Which partner should we approach first?",
      "Which messages are ready to send?",
      "Which accounts must be opened?",
      "What requires counsel?",
      "What requires payment?",
      "What prevents production deployment?",
      "What prevents onboarding our first member?",
      "What can our agents begin doing?",
    ])
      await expect(questions.getByText(q, { exact: true })).toBeVisible();
    await expect(page.getByTestId("decision-first-partner")).toContainText("Fora");
    await expect(page.getByTestId("decision-messages")).toContainText("11 prepared");
    await expect(page.getByTestId("decision-agents")).toContainText("cannot send");
    await expectAccessible(page);

    await page.goto("/command/economics");
    const corrected = page.getByTestId("corrected-economics");
    await expect(corrected.getByTestId("minimum-budget")).toContainText("imputed");
    await expect(corrected.getByTestId("break-even-three")).toContainText("plan");
    await expect(corrected.getByTestId("commitment-black")).toContainText("lifestyle manager");
    await expect(corrected.getByTestId("cash-flow")).toBeVisible();
    await expectAccessible(page);
  });

  test("batch one imports as information requests only", async ({ page, context }) => {
    const info = test.info();
    const rank = String(1 + ((info.repeatEachIndex * 3 + info.retry) % 11));
    await signInAs(context, page, "admin");
    await page.goto("/command/partnerships/outreach/batches");
    const set = page
      .getByTestId("prepared-set")
      .filter({ hasText: "Batch one · supplier inquiries" });
    await set.getByLabel("Batch name").fill(`E2E batch one ${Date.now()}`);
    await set.getByLabel("From rank").fill(rank);
    await set.getByLabel("To rank").fill(rank);
    await set.getByRole("button", { name: /Import/ }).click();
    await expect(page.getByTestId("commitment").first()).toContainText("Information request only");
  });
});

test.describe("Phase VI review", () => {
  test("the founder sees all 31 messages with six separate permissions", async ({
    page,
    context,
  }) => {
    await signInAs(context, page, "admin");
    await page.goto("/command/partnerships/review");
    await expect(page.getByTestId("review-summary")).toContainText("Prepared31");
    await expect(page.getByTestId("permission-kinds").getByRole("listitem")).toHaveCount(6);
    await expect(page.getByTestId("review-batch1-suppliers").locator(":scope > li")).toHaveCount(
      11,
    );
    await expect(page.getByTestId("review-batch1-providers").locator(":scope > li")).toHaveCount(
      10,
    );
    await expect(page.getByTestId("review-batch1-referrals").locator(":scope > li")).toHaveCount(
      10,
    );
    await expect(page.getByTestId("plays").first().locator(":scope > li")).toHaveCount(5);
    // No message is blocked by a quality check.
    await expect(page.getByTestId("review-summary")).toContainText("Blocked by a check0");
  });
});

test.describe("Phase VII activation", () => {
  test("the founder sees the scorecard, the six-category sheet, the first wave and the policy", async ({
    page,
    context,
  }) => {
    await signInAs(context, page, "admin");
    await page.goto("/command/activation");
    const card = page.getByTestId("scorecard");
    await expect(card).toContainText("Demo mode");
    await expect(card.getByTestId("scorecard-supply")).toContainText("no record");
    await expect(page.getByTestId("sheet-do-now")).toContainText("Decide how outreach is approved");
    for (const id of ["free", "credentials", "commitment", "legal", "spending"])
      await expect(
        page.getByTestId(`sheet-${id}`).or(page.getByText("Nothing here.")).first(),
      ).toBeVisible();
    await expect(page.getByTestId("sheet-before-member")).toContainText(
      "Form the operating company",
    );
    await expectAccessible(page);

    await page.goto("/command/partnerships/review");
    await expect(page.getByTestId("first-wave").locator(":scope > li")).toHaveCount(5);
    await expect(page.getByTestId("response-playbook")).toContainText("never accepted");

    await page.goto("/command/partnerships/outreach");
    await expect(page.getByTestId("founder-led-policy")).toContainText("Founder-led introductions");
    await expect(page.getByTestId("founder-led-status")).toContainText("not adopted");
    await expectAccessible(page);
  });

  test("a visitor asks for a founder conversation without applying; staff see and close it", async ({
    page,
    context,
  }) => {
    await page.goto("/contact?topic=consultation");
    await expect(page.getByLabel("About")).toHaveValue("consultation");
    await page.getByLabel("Name").fill("Consultation Visitor");
    await page.getByLabel("Email").fill("consult@visitor.test");
    await page.getByLabel("Message").fill("I would like a short conversation before applying.");
    await page.getByRole("button", { name: /send/i }).click();
    await expect(page.getByText("Thank you. We will reply personally.")).toBeVisible();

    await signInAs(context, page, "admin");
    await page.goto("/command/applications");
    const item = page.getByTestId("inquiry").filter({ hasText: "Consultation Visitor" }).first();
    await expect(item).toContainText("Conversation with the founder");
    await item.getByRole("button", { name: "Mark handled" }).click();
    await expect(item).toContainText("Handled");
  });
});

test.describe("Phase IV launch", () => {
  test("the Activation Desk lists founder actions with the AI cap; economics keeps cash apart", async ({
    page,
    context,
  }) => {
    await signInAs(context, page, "admin");
    await page.goto("/command/activation");
    await expect(page.getByTestId("activation-summary")).toContainText("Open launch blockers");
    await expect(page.getByTestId("ai-budget")).toContainText("of $50.00");
    await expect(page.getByTestId("activation-next").getByRole("listitem").first()).toBeVisible();
    await page.goto("/command/economics");
    const plan = page.getByTestId("launch-economics");
    await expect(plan.getByTestId("cash-collected")).toHaveText("$0");
    await expect(plan).toContainText("Founding Membership");
    await expect(plan).toContainText("Revenue recognized in year one");
    await page.goto("/command/payments");
    await expect(page.getByTestId("payments-mode")).toContainText(/test/i);
  });

  test("a batch goes from import to founder authorization before anything is recorded as sent", async ({
    page,
    context,
  }) => {
    const name = `E2E referrals ${Date.now()}`;
    // A draft already in a batch is skipped on re-import, so each attempt takes its own rank.
    const info = test.info();
    const rank = String(1 + ((info.repeatEachIndex * 3 + info.retry) % 30));
    await signInAs(context, page, "admin");
    await page.goto("/command/partnerships/outreach/batches");
    const set = page.getByTestId("prepared-set").filter({ hasText: "Referral relationships" });
    await set.getByLabel("Batch name").fill(name);
    await set.getByLabel("From rank").fill(rank);
    await set.getByLabel("To rank").fill(rank);
    await set.getByRole("button", { name: "Import as a batch" }).click();
    await page.waitForURL(/\/outreach\/batches\/[0-9a-f-]{36}$/);
    const batchUrl = page.url();
    await expect(page.getByRole("button", { name: /Record as sent/ })).toHaveCount(0);
    await page
      .getByLabel("Approved sender")
      .selectOption({ label: "Rhea Linden · rhea@biluxr.example" });
    await page.getByRole("button", { name: "Assign sender" }).click();
    await expect(page.getByTestId("batch-message").first()).toContainText("Rhea Linden");

    await signInAs(context, page, "concierge");
    await page.goto(batchUrl);
    await page.getByRole("button", { name: "Approve", exact: true }).click();
    await expect(page.getByTestId("batch-approved-count")).toContainText("1 of 1");
    await page.getByRole("button", { name: "Mark ready for the founder" }).click();
    await expect(page.getByRole("button", { name: /^Authorize/ })).toHaveCount(0);

    await signInAs(context, page, "admin");
    await page.goto(batchUrl);
    await page
      .getByLabel("What you are authorizing")
      .fill("One introduction, for the end-to-end run.");
    await page.getByRole("button", { name: "Authorize 1 message" }).click();
    await page.getByRole("button", { name: "Record as sent" }).click();
    await expect(page.getByTestId("batch-message").first()).toContainText("Sent by a person");
    await expect(page.getByRole("button", { name: "Record as sent" })).toHaveCount(0);
    await expectAccessible(page);
  });

  test("a member shows a one-time code; a partner checks it once", async ({ page, context }) => {
    await signInAs(context, page, "member");
    await page.goto("/app/membership");
    const panel = page.getByTestId("credential-code");
    await panel.getByRole("button", { name: "Show a one-time code" }).click();
    const code = (await panel.getByTestId("issued-code").textContent())!.trim();
    expect(code).toMatch(/^BXV-[0-9A-F]{5}-[0-9A-F]{5}$/);
    await expectAccessible(page);

    await signInAs(context, page, "partner");
    await page.goto("/partner/verify");
    await page.getByLabel("Member's code").fill(code);
    await page.getByRole("button", { name: "Check code" }).click();
    await expect(page.getByTestId("verify-result")).toContainText("Valid — current member");
    await page.getByLabel("Member's code").fill(code);
    await page.getByRole("button", { name: "Check code" }).click();
    await expect(page.getByTestId("verify-result")).toContainText("Already used");
    await expectAccessible(page);
  });

  test("the studio keeps three finalists open and accepts external candidates", async ({
    page,
    context,
  }) => {
    await signInAs(context, page, "admin");
    await page.goto("/studio/identity");
    await expect(page.getByText("Three finalists · no decision recorded")).toBeVisible();
    await expect(page.getByText(/Opening is not the default/)).toBeVisible();
    await expect(page.getByTestId("implied-b-variations").getByRole("article")).toHaveCount(4);
    await expect(page.getByTestId("external-candidates")).toContainText(
      "No external candidates yet",
    );
    await expectNoHorizontalOverflow(page);
  });
});
