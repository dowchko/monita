import AppBar from "@mui/material/AppBar";
import Avatar from "@mui/material/Avatar";
import Toolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";

export default function Header() {
  return (
    <AppBar
      position="sticky"
      color="inherit"
      elevation={0}
      sx={{ bgcolor: "background.paper", borderBottom: "1px solid #E1E6F0" }}
    >
      <Toolbar sx={{ justifyContent: "flex-end", gap: 1.5, minHeight: 64 }}>
        <Typography variant="body2" color="text.secondary">
          Admin
        </Typography>
        <Avatar
          sx={{
            width: 36,
            height: 36,
            bgcolor: "#DCE3F7",
            color: "#2B44A8",
            fontSize: 14,
            fontWeight: 700,
          }}
        >
          A
        </Avatar>
      </Toolbar>
    </AppBar>
  );
}
