import Box from "@mui/material/Box";
import Paper from "@mui/material/Paper";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";

export const dynamic = "force-dynamic";

const alerts = [{ id: 1, name: "1", description: "test" }];
const columns = [
  { label: "Name", width: "30%" },
  { label: "Description", width: "70%" },
];

export default async function AlertsPage() {
  return (
    <Box
      sx={{
        p: { xs: 2, md: 4.5 },
        display: "flex",
        flexDirection: "column",
        gap: 3,
      }}
    >
      <Typography variant="h1" component="h1">
        Alerts
      </Typography>

      <TableContainer component={Paper} sx={{ width: "100%" }}>
        <Table sx={{ width: "100%", minWidth: 640, tableLayout: "fixed" }}>
          <TableHead>
            <TableRow>
              {columns.map((c) => (
                <TableCell
                  key={c.label}
                  sx={{ width: c.width, fontWeight: 600 }}
                >
                  {c.label}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {alerts.map((a) => (
              <TableRow key={a.id} hover>
                <TableCell>{a.name}</TableCell>
                <TableCell>{a.description}</TableCell>
              </TableRow>
            ))}
            {alerts.length === 0 && (
              <TableRow>
                <TableCell colSpan={2}>Alert alga baina.</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}
