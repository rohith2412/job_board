import { describe, expect, it } from "vitest";
import { findDetails, fullPlace } from "./resume.js";

describe("details from a resume", () => {
  it("reads a usual header", () => {
    expect(findDetails(["JANE O'DOE", "Toronto, ON | +1 (416) 555-0100 | jane.doe@example.com", "linkedin.com/in/janedoe | github.com/janedoe | janedoe.dev", "EXPERIENCE", "Acme, Austin, TX | 2019 - 2023"])).toEqual({
      firstName: "Jane", lastName: "O'Doe", email: "jane.doe@example.com", phone: "+1 (416) 555-0100", location: "Toronto, Ontario, Canada",
      linkedin: "https://linkedin.com/in/janedoe", github: "https://github.com/janedoe", website: "https://janedoe.dev",
    });
  });

  it("reads other ways of writing it", () => {
    const d = findDetails(["Curriculum Vitae", "Software Engineer", "Arjun de Souza | Bengaluru, Karnataka, India", "98765 43210", "LinkedIn · GitHub", "Summary", "Built x at acme.com"], ["mailto:arjun@example.in", "https://www.linkedin.com/in/arjun/", "https://github.com/arjun/project", "https://github.com/arjun"]);
    expect(d).toEqual({ firstName: "Arjun", lastName: "de Souza", email: "arjun@example.in", phone: "98765 43210", location: "Bengaluru, Karnataka, India", linkedin: "https://www.linkedin.com/in/arjun/", github: "https://github.com/arjun" });
  });

  it("finds the city in a full address", () => {
    expect(findDetails(["Sam Lee", "12 Main St, San Jose, CA 95112"]).location).toBe("San Jose, California, United States");
    expect(findDetails(["Sam Lee", "London, UK"]).location).toBe("London, United Kingdom");
  });

  it("writes a place out in full", () => {
    expect(fullPlace("Toronto, ON")).toBe("Toronto, Ontario, Canada");
    expect(fullPlace("Toronto, ON, Canada")).toBe("Toronto, Ontario, Canada");
    expect(fullPlace("Oslo")).toBe("Oslo");
  });

  it("leaves out what isn't there", () => {
    expect(findDetails([])).toEqual({});
    expect(findDetails(["Experience", "2018 - 2020 2021 - 2023", "Led teams, grew sales"])).toEqual({});
  });
});
