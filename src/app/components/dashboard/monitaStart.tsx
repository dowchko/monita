"use client";

import { useState } from "react";
import {
  Box,
  Paper,
  Typography,
  TextField,
  Button,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  CircularProgress,
} from "@mui/material";

export default function MonitaStart() {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [loading, setLoading] = useState(false);
  const [started, setStarted] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState("");

  const invalidDate = !startDate || !endDate || startDate > endDate;

  const days = invalidDate
    ? 0
    : Math.round(
        (new Date(endDate).getTime() - new Date(startDate).getTime()) /
          86400000,
      ) + 1;

  const handleStart = async () => {
    if (loading || started || invalidDate) return;

    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/monita/start", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          start_date: startDate,
          end_date: endDate,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Monita эхлүүлэхэд алдаа гарлаа.");
      }

      setStarted(true);
      setConfirm(false);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Алдаа гарлаа.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Paper
      variant="outlined"
      sx={{
        p: 3,
        borderRadius: 3,
      }}
    >
      <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.5 }}>
        Monita эхлүүлэх
      </Typography>

      <Typography color="text.secondary" sx={{ mb: 3 }}>
        Арга хэмжээний эхлэх болон дуусах огноог тохируулна уу.
      </Typography>

      <Box
        sx={{
          display: "flex",
          flexWrap: "wrap",
          gap: 2,
          alignItems: "center",
        }}
      >
        <TextField
          type="date"
          label="Эхлэх огноо"
          size="small"
          value={startDate}
          disabled={loading || started}
          onChange={(e) => setStartDate(e.target.value)}
          slotProps={{
            inputLabel: { shrink: true },
          }}
          sx={{ minWidth: 200 }}
        />

        <TextField
          type="date"
          label="Дуусах огноо"
          size="small"
          value={endDate}
          disabled={loading || started}
          onChange={(e) => setEndDate(e.target.value)}
          slotProps={{
            inputLabel: { shrink: true },
            htmlInput: { min: startDate },
          }}
          sx={{ minWidth: 200 }}
        />

        <Box sx={{ flex: 1 }}>
          <Typography color="text.secondary" variant="caption">
            Нийт үргэлжлэх хугацаа
          </Typography>

          <Typography
            sx={{
              fontSize: 24,
              fontWeight: 700,
              color: "primary.main",
            }}
          >
            {days} өдөр
          </Typography>
        </Box>

        <Button
          variant="contained"
          disabled={loading || started || invalidDate}
          onClick={() => setConfirm(true)}
          sx={{
            minHeight: 40,
            textTransform: "none",
          }}
        >
          {started ? "Monita эхэлсэн" : "Monita эхлүүлэх"}
        </Button>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mt: 2 }}>
          {error}
        </Alert>
      )}

      {started && (
        <Alert severity="success" sx={{ mt: 2 }}>
          Monita амжилттай эхэллээ.
        </Alert>
      )}

      <Dialog open={confirm} onClose={() => !loading && setConfirm(false)}>
        <DialogTitle>Monita эхлүүлэх үү?</DialogTitle>

        <DialogContent>
          <Typography>
            {startDate} — {endDate}
          </Typography>

          <Alert severity="warning" sx={{ mt: 2 }}>
            Хэрэглэгчдэд нууц үг үүсгэж, SMS илгээх ажиллагаа эхэлнэ.
          </Alert>
        </DialogContent>

        <DialogActions>
          <Button disabled={loading} onClick={() => setConfirm(false)}>
            Болих
          </Button>

          <Button
            variant="contained"
            disabled={loading}
            onClick={handleStart}
            startIcon={loading ? <CircularProgress size={18} /> : undefined}
          >
            {loading ? "Эхлүүлж байна..." : "Эхлүүлэх"}
          </Button>
        </DialogActions>
      </Dialog>
    </Paper>
  );
}
