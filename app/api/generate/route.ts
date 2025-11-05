import { NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { MongoClient } from "mongodb";



export async function GET() {
  try {
    const uri = process.env.DATABASE_URL;
    if (!uri) {
      throw new Error(
        "DATABASE_URL is required. Set it in your environment (.env.local)"
      );
    }
    const client = new MongoClient(uri);
    await client.connect();
    const db=client.db();

    // 🧩 Fetch team names from DB
    const teams = await db.collection("Teams").find().toArray();
    const teamNames = teams.map((t) => t.name);

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Events Template");

    // Define headers
    sheet.columns = [
      { header: "Name", key: "name", width: 30 },
      { header: "Event Date (YYYY-MM-DD)", key: "eventDate", width: 20 },
      { header: "Description", key: "description", width: 40 },
      { header: "Team", key: "team", width: 25 },
      { header: "Location URL", key: "locationUrl", width: 50 },
    ];

    // Example row
    sheet.addRow({
      name: "Sample Event",
      eventDate: "2025-11-04",
      description: "Event Description",
      team: teamNames[0] || "mela",
      locationUrl: "https://maps.app.goo.gl/example",
    });

    // 🧮 Add validation rules
    (sheet as any).dataValidations.add("B2:B1000", {
      type: "date",
      operator: "between",
      allowBlank: false,
      formulae: ["2020-01-01", "2030-12-31"],
      showErrorMessage: true,
      errorTitle: "Invalid Date",
      error: "Enter a valid date between 2020 and 2030 (YYYY-MM-DD)",
    });

    (sheet as any).dataValidations.add("E2:E1000", {
      type: "custom",
      formulae: ['=AND(LEFT(E2,8)="https://")'],
      showErrorMessage: true,
      errorTitle: "Invalid URL",
      error: "Must start with https://",
    });

    // ✅ Dynamic dropdown for teams
    if (teamNames.length > 0) {
      // Excel supports max 255 chars in list formula, so join safely
      const teamList = teamNames.join(",");
      (sheet as any).dataValidations.add("D2:D1000", {
        type: "list",
        allowBlank: false,
        formulae: [`"${teamList}"`],
        showErrorMessage: true,
        errorTitle: "Invalid Team",
        error: "Select a valid team from dropdown",
      });
    }

    // Style headers
    sheet.getRow(1).eachCell((cell) => {
      cell.font = { bold: true };
      cell.alignment = { horizontal: "center" };
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FFDCE6F1" },
      };
      cell.border = {
        top: { style: "thin" },
        left: { style: "thin" },
        bottom: { style: "thin" },
        right: { style: "thin" },
      };
    });

    // Create buffer
    const buffer = await workbook.xlsx.writeBuffer();

    return new NextResponse(buffer, {
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename=events-template.xlsx`,
      },
    });
  } catch (err) {
    console.error("❌ Excel export error:", err);
    return NextResponse.json({ error: "Failed to generate Excel" }, { status: 500 });
  }
}
