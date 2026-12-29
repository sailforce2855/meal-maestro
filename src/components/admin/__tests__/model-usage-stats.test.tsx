import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { ModelUsageStats } from "../model-usage-stats";

it("shows a small total as a fraction of a dollar and not as thousands", () => {
  render(
    <ModelUsageStats
      data={[
        {
          model: "openai/gpt-4o-mini",
          totalCalls: 3,
          totalTokens: 10714,
          totalCost: 0.002432,
          averageTokensPerCall: 3571,
          percentageOfTotal: 7.9,
        },
      ]}
    />
  );
  expect(screen.getByText("$0.0024")).toBeInTheDocument();
  expect(screen.getByText("$0.000811")).toBeInTheDocument();
});
