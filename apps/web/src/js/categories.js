/** Category list derived from the catalog, used by the filter select. */
export function collectCategories(vehicles, allLabel = "Todas") {
  const categories = [];
  for (const vehicle of vehicles) {
    if (vehicle.category && !categories.includes(vehicle.category)) categories.push(vehicle.category);
  }
  return [allLabel, ...categories];
}

/** Brand list derived from the catalog, sorted for the filter select. */
export function collectBrands(vehicles) {
  const brands = [];
  for (const vehicle of vehicles) {
    if (vehicle.brand && !brands.includes(vehicle.brand)) brands.push(vehicle.brand);
  }
  return brands.sort((a, b) => a.localeCompare(b, "es", { sensitivity: "base" }));
}
