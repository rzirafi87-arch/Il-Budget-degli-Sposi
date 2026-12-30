import fs from "node:fs";
import path from "node:path";

describe("Branch 41 authenticated mobile header", () => {
  const shell = fs.readFileSync(path.join(process.cwd(), "src/components/ClientLayoutShell.tsx"), "utf8");
  const userMenu = fs.readFileSync(path.join(process.cwd(), "src/components/UserMenu.tsx"), "utf8");

  it("keeps the mobile brand and authenticated actions inside the viewport", () => {
    // On phones only the square mark shows; the full ILMIOBUDGET logo starts at sm.
    expect(shell).toContain("BrandMark className=\"h-10 w-10 shrink-0 sm:hidden\"");
    expect(shell).toContain("hidden min-w-0 flex-col sm:flex");
    expect(shell).toContain("flex min-w-0 shrink-0 items-center");
    expect(shell.match(/hidden xl:contents/g)).toHaveLength(2);
    expect(userMenu).toContain('className="truncate"');
    expect(userMenu).toContain('className: "max-w-40 sm:max-w-60"');
  });
});
