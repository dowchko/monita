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
  Avatar,
} from "@mui/material";

import GiftList from "../GiftList";
import StatCard from "../StatCard";
import MonitaStart from "./monitaStart";

import type { Gift } from "@/app/data/gifts";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";

type DashboardStats = {
  sentToday: number;
  receivedToday: number;
  pending: number;
};

type MonitaUser = {
  id: number;
  userId: number;
  firstname: string;
  lastname: string;
  department: string | null;

  receivedId: number;
  receivedFirstname: string;
  receivedLastname: string;
  receivedDepartment: string | null;

  selectedAt: string;
};
const matches = (g: Gift, q: string) =>
  [g.id, g.from, g.to, g.item].some((v) =>
    String(v ?? "")
      .toLowerCase()
      .includes(q),
  );

export default function Dashboard() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [sent, setSent] = useState<Gift[]>([]);
  const [received, setReceived] = useState<Gift[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [monitaUsers, setMonitaUsers] = useState<MonitaUser[]>([]);

  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const isAdmin =
    (session?.user as { role?: string } | undefined)?.role === "ADMIN";

  const q = query.trim().toLowerCase();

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

        setSent(result.data.sent ?? []);
        setReceived(result.data.received ?? []);
        setStats(result.data.stats ?? null);
        setMonitaUsers(result.data.monitaUsers ?? []);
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

  // Илгээсэн бэлгийн хайлт
  const filteredSent = useMemo(
    () => sent.filter((g) => matches(g, q)),
    [sent, q],
  );

  // Хүлээн авсан бэлгийн хайлт
  const filteredReceived = useMemo(
    () => received.filter((g) => matches(g, q)),
    [received, q],
  );

  // Monita сугалсан хэрэглэгчдийн хайлт
  const filteredMonita = useMemo(
    () =>
      monitaUsers.filter((user) =>
        [
          user.userId,
          user.firstname,
          user.lastname,
          user.department,
          user.receivedId,
          user.receivedFirstname,
          user.receivedLastname,
          user.receivedDepartment,
        ].some((value) =>
          String(value ?? "")
            .toLowerCase()
            .includes(q),
        ),
      ),
    [monitaUsers, q],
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
        {/* Header */}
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
          <Box
            sx={{
              display: "flex",
              justifyContent: "center",
              p: 5,
            }}
          >
            <CircularProgress />
          </Box>
        ) : (
          <>
            {/* Statistics */}
            <Grid container spacing={2}>
              {stats && (
                <>
                  <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
                    <StatCard
                      label="Gifts sent today"
                      value={stats.sentToday}
                      color="#2B44A8"
                    />
                  </Grid>

                  <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
                    <StatCard
                      label="Gifts received today"
                      value={stats.receivedToday}
                      color="#0B6B50"
                    />
                  </Grid>

                  <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
                    <StatCard
                      label="Pending delivery"
                      value={stats.pending}
                      color="#8A5300"
                    />
                  </Grid>
                </>
              )}

              <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
                <StatCard
                  label="Monita selected"
                  value={monitaUsers.length}
                  color="#7C3AED"
                />
              </Grid>
            </Grid>

            {/* Gifts list */}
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

            {/* Monita selected users */}
            <Paper
              variant="outlined"
              sx={{
                borderRadius: 3,
                p: { xs: 2, md: 3 },
              }}
            >
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  mb: 2,
                  gap: 2,
                }}
              >
                <Box>
                  <Typography sx={{ fontSize: 18, fontWeight: 700 }}>
                    Monita сугалсан хэрэглэгчид
                  </Typography>

                  <Typography variant="body2" color="text.secondary">
                    Өөрийн Monita-г амжилттай сугалсан хүмүүс
                  </Typography>
                </Box>

                <Chip
                  label={`${monitaUsers.length} хүн`}
                  color="success"
                  size="small"
                />
              </Box>

              {filteredMonita.length === 0 && (
                <Typography
                  color="text.secondary"
                  sx={{ py: 3, textAlign: "center" }}
                >
                  Хэрэглэгчийн мэдээлэл байхгүй байна.
                </Typography>
              )}

              {filteredMonita.map((user) => (
                <Box key={user.id}>
                  <Divider />

                  <Grid
                    container
                    spacing={2}
                    sx={{ py: 2, alignItems: "center" }}
                  >
                    <Grid size={{ xs: 12, sm: 5 }}>
                      <Typography variant="caption" color="text.secondary">
                        Сугалсан хүн
                      </Typography>

                      <Typography sx={{ fontWeight: 700 }}>
                        {user.lastname} {user.firstname}
                      </Typography>

                      <Typography variant="body2" color="text.secondary">
                        {user.department} · ID: {user.userId}
                      </Typography>
                    </Grid>

                    <Grid size={{ xs: 12, sm: 1 }}>
                      <Typography
                        sx={{
                          fontSize: 24,
                          fontWeight: 700,
                          textAlign: "center",
                          color: "primary.main",
                        }}
                      >
                        →
                      </Typography>
                    </Grid>

                    <Grid size={{ xs: 12, sm: 4 }}>
                      <Typography variant="caption" color="text.secondary">
                        Сугалагдсан хүн
                      </Typography>

                      <Typography
                        sx={{ fontWeight: 700, color: "success.main" }}
                      >
                        {user.receivedLastname} {user.receivedFirstname}
                      </Typography>

                      <Typography variant="body2" color="text.secondary">
                        {user.receivedDepartment} · ID: {user.receivedId}
                      </Typography>
                    </Grid>

                    <Grid size={{ xs: 12, sm: 2 }}>
                      <Chip label="Сугалсан" color="success" size="small" />

                      <Typography
                        variant="caption"
                        color="text.secondary"
                        sx={{ display: "block", mt: 1 }}
                      >
                        {new Date(user.selectedAt).toLocaleString("mn-MN", {
                          timeZone: "Asia/Ulaanbaatar",
                        })}
                      </Typography>
                    </Grid>
                  </Grid>
                </Box>
              ))}
            </Paper>
          </>
        )}
      </Box>
    </Box>
  );
}
