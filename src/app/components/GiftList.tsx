import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import type { Gift, GiftStatus } from "@/app/data/gifts";

const statusView: Record<
  GiftStatus,
  { label: string; tone: "success" | "warning" }
> = {
  delivered: { label: "Delivered", tone: "success" },
  pending: { label: "Pending", tone: "warning" },
  opened: { label: "Opened", tone: "success" },
  unopened: { label: "Not opened", tone: "warning" },
};

interface Props {
  title: string;
  direction: "sent" | "received";
  rows: Gift[];
}

export default function GiftList({ title, direction, rows }: Props) {
  return (
    <Paper sx={{ p: 2.5 }}>
      <Typography variant="h6" sx={{ mb: 1 }}>
        {title}
      </Typography>
      {rows.length === 0 && (
        <Typography color="text.secondary" sx={{ py: 3 }}>
          No gifts match your search.
        </Typography>
      )}
      {rows.map((g) => {
        const { label, tone } = statusView[g.status];
        return (
          <Box key={g.id}>
            <Divider />
            <Box
              sx={{ display: "flex", alignItems: "center", gap: 1.5, py: 1.5 }}
            >
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {direction === "sent"
                    ? `${g.from} → ${g.to}`
                    : `${g.to} ← ${g.from}`}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {g.item} · {g.id} · {g.time}
                </Typography>
              </Box>
              <Chip
                size="small"
                label={label}
                sx={{
                  fontWeight: 600,
                  bgcolor: `${tone}.light`,
                  color: `${tone}.main`,
                }}
              />
            </Box>
          </Box>
        );
      })}
    </Paper>
  );
}
