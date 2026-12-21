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
const users = [
  {
    id: 1,
    firstName: "Bat-Erdene",
    lastName: "Ganbold",
    departmentName: "Sales",
    jobName: "Account manager",
  },
  {
    id: 2,
    firstName: "Saruul",
    lastName: "Dorj",
    departmentName: "Marketing",
    jobName: "Designer",
  },
  {
    id: 3,
    firstName: "Tuvshin",
    lastName: "Enkhbat",
    departmentName: "Engineering",
    jobName: "Developer",
  },
  {
    id: 4,
    firstName: "Oyun",
    lastName: "Batsuuri",
    departmentName: "Finance",
    jobName: "Accountant",
  },
  {
    id: 5,
    firstName: "Naran",
    lastName: "Erdene",
    departmentName: "HR",
    jobName: "Recruiter",
  },
];
const columns = [
  { label: "First name", width: "22%" },
  { label: "Last name", width: "22%" },
  { label: "Department", width: "28%" },
  { label: "Job", width: "28%" },
];

export default async function UsersPage() {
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
        Users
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
            {users.map((u) => (
              <TableRow key={u.id} hover>
                <TableCell>{u.firstName}</TableCell>
                <TableCell>{u.lastName}</TableCell>
                <TableCell>{u.departmentName}</TableCell>
                <TableCell>{u.departmentName}</TableCell>
                <TableCell>{u.jobName}</TableCell>
              </TableRow>
            ))}
            {users.length === 0 && (
              <TableRow>
                <TableCell colSpan={4}>Hereglegch alga baina.</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}
