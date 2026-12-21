import { describe, expect, it } from "vitest";
import {
  RIVAS_LOCATION,
  TILE_ATTRIBUTION,
  TILE_URL,
  buildDirectionsLink,
  buildMapsLink,
} from "../js/maps.js";

describe("map links", () => {
  it("searches the address in Google Maps", () => {
    const link = buildMapsLink(RIVAS_LOCATION);
    expect(link).toBe(
      "https://www.google.com/maps/search/?api=1&query=Primera%20Junta%201022%2C%20Gualeguaych%C3%BA%2C%20Entre%20R%C3%ADos%2C%20Argentina",
    );
  });

  it("opens Google Maps with the dealership address as destination", () => {
    expect(buildDirectionsLink(RIVAS_LOCATION)).toBe(
      "https://www.google.com/maps/dir/?api=1&destination=Primera%20Junta%201022%2C%20Gualeguaych%C3%BA%2C%20Entre%20R%C3%ADos%2C%20Argentina",
    );
  });

  it("falls back to the coordinates when no address is given", () => {
    expect(buildDirectionsLink({ lat: 1.5, lng: -2.25 })).toContain("destination=1.5%2C-2.25");
  });

  it("centres the map on the salon at Primera Junta 1022", () => {
    expect(RIVAS_LOCATION.lat).toBeCloseTo(-32.993329, 4);
    expect(RIVAS_LOCATION.lng).toBeCloseTo(-58.521745, 4);
  });
});

describe("openstreetmap tiles", () => {
  it("points at the OSM raster server", () => {
    expect(TILE_URL).toBe("https://tile.openstreetmap.org/{z}/{x}/{y}.png");
  });

  it("credits OpenStreetMap with a link to the copyright page", () => {
    expect(TILE_ATTRIBUTION).toContain("OpenStreetMap");
    expect(TILE_ATTRIBUTION).toContain("https://www.openstreetmap.org/copyright");
  });
});
