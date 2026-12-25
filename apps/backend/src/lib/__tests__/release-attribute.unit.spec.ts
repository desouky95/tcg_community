import { withRelease } from "../../search/helpers/attribute-values";

test("the product type alone decides the release attribute", () => {
  expect(withRelease(["team:Liverpool", "release:Coming Soon"], "Pre-order")).toEqual(["team:Liverpool", "release:Pre-order"]);
  expect(withRelease(["release:Pre-order"], "Box")).toEqual([]);
  expect(withRelease(["release:Pre-order"])).toEqual([]);
});
