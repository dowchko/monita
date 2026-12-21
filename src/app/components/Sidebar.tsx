"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Box from "@mui/material/Box";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemText from "@mui/material/ListItemText";
import Typography from "@mui/material/Typography";

const nav = [
  { label: "Dashboard", href: "/dashboard" },
  { label: "Gifts sent", href: "/sent" },
  { label: "Gifts received", href: "/received" },
  { label: "Users", href: "/users" },
  { label: "Alerts", href: "/alerts" },
  { label: "Monita", href: "/monita" },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <Box
      component="nav"
      sx={{
        display: { xs: "none", md: "block" },
        width: 220,
        flexShrink: 0,
        bgcolor: "#141C2B",
        p: 2.5,
      }}
    >
      <Typography sx={{ color: "#fff", fontWeight: 700, fontSize: 20, mb: 3 }}>
        Gift Monitor
      </Typography>
      <List disablePadding>
        {nav.map(({ label, href }) => {
          const active =
            href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <ListItemButton
              key={href}
              component={Link}
              href={href}
              selected={active}
              sx={{
                borderRadius: 2,
                color: "#B8C1D6",
                minHeight: 44,
                "&.Mui-selected, &.Mui-selected:hover": {
                  bgcolor: "#2A3550",
                  color: "#fff",
                },
              }}
            >
              <ListItemText
                primary={label}
                slotProps={{
                  primary: {
                    sx: {
                      fontSize: 14,
                      fontWeight: active ? 600 : 400,
                    },
                  },
                }}
              />
            </ListItemButton>
          );
        })}
      </List>
    </Box>
  );
}
