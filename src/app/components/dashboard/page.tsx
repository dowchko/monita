"use client";
import { useMemo, useState, useEffect } from "react";
import Box from "@mui/material/Box";
import Grid from "@mui/material/Grid";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import GiftList from "../GiftList";
import StatCard from "../StatCard";
import { receivedGifts, sentGifts, stats, type Gift } from "@/app/data/gifts";
import MonitaStart from "./monitaStart";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";

const matches = (g: Gift, q: string) =>
  [g.id, g.from, g.to, g.item].some((v) => v.toLowerCase().includes(q));

export default function Dashboard() {
  const { data: session, status, update } = useSession();

  const router = useRouter();
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
    }
  }, [session, status, router]);

  const sent = useMemo(() => sentGifts.filter((g) => matches(g, q)), [q]);
  const received = useMemo(
    () => receivedGifts.filter((g) => matches(g, q)),
    [q],
  );

  return (
    <Box sx={{ display: "flex", minHeight: "100vh" }}>
      <Box
        component="main"
        sx={{
          flex: 1,
          minWidth: 0,
          p: { xs: 2, md: 4.5 },
          display: "flex",
          flexDirection: "column",
          gap: 3,
        }}
      >
        <Box
          sx={{
            display: "flex",
            flexWrap: "wrap",
            gap: 2,
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <Box>
            <Typography variant="h1" component="h1">
              Overview
            </Typography>
            <Typography color="text.secondary">
              Live gift activity across all users
            </Typography>
          </Box>
          <TextField
            size="small"
            label="Search user or gift ID"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            sx={{ minWidth: 260, bgcolor: "background.paper" }}
          />
        </Box>
        <MonitaStart />
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 4 }}>
            <StatCard
              label="Gifts sent today"
              value={stats.sentToday}
              color="#2B44A8"
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <StatCard
              label="Gifts received today"
              value={stats.receivedToday}
              color="#0B6B50"
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <StatCard
              label="Pending delivery"
              value={stats.pending}
              color="#8A5300"
            />
          </Grid>
        </Grid>

        <Grid container spacing={2}>
          <Grid size={{ xs: 12, lg: 6 }}>
            <GiftList title="Gifts sent" direction="sent" rows={sent} />
          </Grid>
          <Grid size={{ xs: 12, lg: 6 }}>
            <GiftList
              title="Gifts received"
              direction="received"
              rows={received}
            />
          </Grid>
        </Grid>
      </Box>
    </Box>
  );
}
