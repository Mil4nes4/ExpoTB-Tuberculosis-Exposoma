import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { DataTable } from "@/components/data-table";

afterEach(cleanup);
it("ordena y filtra resultados usando controles con etiqueta", () => {
  render(
    <DataTable
      columns={["País", "Año"]}
      rows={[
        { País: "Perú", Año: 2019 },
        { País: "Chile", Año: 2018 },
      ]}
    />,
  );
  const table = screen.getByRole("table");
  fireEvent.click(within(table).getByRole("button", { name: "País" }));
  expect(within(table).getAllByRole("row")[1]?.textContent).toContain("Chile");
  fireEvent.change(screen.getByRole("searchbox", { name: "Filtrar tabla" }), {
    target: { value: "Perú" },
  });
  expect(within(table).queryByText("Chile")).toBeNull();
  expect(within(table).getByText("Perú").textContent).toBe("Perú");
});
