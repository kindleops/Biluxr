import { expect, test } from "@playwright/test";
import { VIEWPORTS, expectAccessible, expectNoHorizontalOverflow, signInAs } from "./helpers";

const MEMBER_PAGES = [
  "/app",
  "/app/concierge",
  "/app/journeys",
  "/app/access",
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
    await page.keyboard.press("j");
    const first = page.locator("[data-nav-row]").first();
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
      "/command/cohort",
      "/command/analytics",
      "/command/economics",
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
