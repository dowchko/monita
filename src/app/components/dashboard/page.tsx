"use client";

import { useMemo, useState, useEffect } from "react";
import {
  Box,
  Grid,
  TextField,
  Typography,
  CircularProgress,
  Alert,
  Paper,
  Chip,
  Divider,
} from "@mui/material";

import StatCard from "../StatCard";
import MonitaStart from "./monitaStart";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";

type Gift = {
  id: string;
  from: string;
  to: string;
  item: string;
  time: string;
  status: string;
  day?: number;
};

type DashboardStats = {
  sentToday: number;
  receivedToday: number;
  pending: number;
};

const matches = (g: Gift, q: string) =>
  [g.id, g.from, g.to, g.item].some((v) =>
    String(v ?? "")
      .toLowerCase()
      .includes(q),
  );

// Бодит API мэдээлэл харуулах component
function GiftList({
  title,
  direction,
  rows,
}: {
  title: string;
  direction: "sent" | "received";
  rows: Gift[];
}) {
  return (
    <Paper
      variant="outlined"
      sx={{
        p: 2.5,
        borderRadius: 3,
        height: "100%",
      }}
    >
      <Typography sx={{ fontSize: 18, fontWeight: 700, mb: 2 }}>
        {title}
      </Typography>

      {rows.length === 0 && (
        <Typography color="text.secondary" sx={{ py: 3 }}>
          Бэлгийн мэдээлэл байхгүй байна.
        </Typography>
      )}

      {rows.map((g) => {
        const status = String(g.status ?? "")
          .replace(/[_-]/g, " ")
          .toLowerCase();

        const success = ["delivered", "opened", "received"].includes(status);

        return (
          <Box key={g.id}>
            <Divider />

            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 2,
                py: 1.8,
              }}
            >
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {direction === "sent"
                    ? `${g.from} → ${g.to}`
                    : `${g.to} ← ${g.from}`}
                </Typography>

                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ overflowWrap: "anywhere" }}
                >
                  {g.item} · {g.id} · {g.time}
                </Typography>
              </Box>

              <Chip
                size="small"
                label={g.status || "Unknown"}
                color={success ? "success" : "warning"}
                sx={{ fontWeight: 600 }}
              />
            </Box>
          </Box>
        );
      })}
    </Paper>
  );
}

export default function Dashboard() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [sent, setSent] = useState<Gift[]>([]);
  const [received, setReceived] = useState<Gift[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);

  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const isAdmin =
    (session?.user as { role?: string } | undefined)?.role === "ADMIN";

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/login");
    }

    if (status === "authenticated" && !isAdmin) {
      router.replace("/monita");
    }
  }, [status, isAdmin, router]);

  useEffect(() => {
    if (status !== "authenticated" || !isAdmin) return;

    const controller = new AbortController();

    const getGifts = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch("/api/monita/list", {
          cache: "no-store",
          signal: controller.signal,
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || "Мэдээлэл авахад алдаа гарлаа.");
        }

        if (
          !Array.isArray(result.data?.sent) ||
          !Array.isArray(result.data?.received)
        ) {
          throw new Error("API response бүтэц буруу байна.");
        }

        setSent(result.data.sent);
        setReceived(result.data.received);
        setStats(result.data.stats ?? null);
      } catch (error) {
        if (!controller.signal.aborted) {
          setError(error instanceof Error ? error.message : "Серверийн алдаа.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    void getGifts();

    return () => controller.abort();
  }, [status, isAdmin]);

  const q = query.trim().toLowerCase();

  const filteredSent = useMemo(
    () => sent.filter((g) => matches(g, q)),
    [sent, q],
  );

  const filteredReceived = useMemo(
    () => received.filter((g) => matches(g, q)),
    [received, q],
  );

  if (status === "loading") {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", p: 5 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (status !== "authenticated" || !isAdmin) {
    return null;
  }

  return (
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
          sx={{
            minWidth: 260,
            bgcolor: "background.paper",
          }}
        />
      </Box>

      <MonitaStart />

      {error && <Alert severity="error">{error}</Alert>}

      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", p: 5 }}>
          <CircularProgress />
        </Box>
      ) : (
        <>
          {stats && (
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
          )}

          <Grid container spacing={2}>
            <Grid size={{ xs: 12, lg: 6 }}>
              <GiftList
                title="Gifts sent"
                direction="sent"
                rows={filteredSent}
              />
            </Grid>

            <Grid size={{ xs: 12, lg: 6 }}>
              <GiftList
                title="Gifts received"
                direction="received"
                rows={filteredReceived}
              />
            </Grid>
          </Grid>
        </>
      )}
    </Box>
  );
}
