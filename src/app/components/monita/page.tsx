"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import confetti from "canvas-confetti";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import type { SxProps, Theme } from "@mui/material/styles";

// Set to false after implementing the authenticated API endpoints below.
const DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === "true";
const ALLOW_REDRAW = process.env.NEXT_PUBLIC_ALLOW_REDRAW === "true";
const STORAGE_KEY = "gift-monitor-monita-demo-v1";
const API_URL = "/api/monita";

type Monita = {
  id: string | number;
  firstname: string;
  lastname: string;
  department_name: string | null;
  jop_name: string | null;
};

type Stage =
  | "loading"
  | "idle"
  | "drawing"
  | "opening"
  | "revealed"
  | "unavailable";
type ApiResponse = { monita: Monita | null; message?: string };

const DEMO_MONITA: Monita = {
  id: 1,
  firstname: "Дашдорж",
  lastname: "Бат",
  department_name: "Мэдээллийн технологийн газар",
  jop_name: "Програм хөгжүүлэгч",
};

const wait = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

async function requestMonita(method: "GET" | "POST"): Promise<Monita | null> {
  if (DEMO_MODE) {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return JSON.parse(saved) as Monita;
    if (method === "GET") return null;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(DEMO_MONITA));
    return DEMO_MONITA;
  }

  const response = await fetch(method === "GET" ? API_URL : `${API_URL}/draw`, {
    method,
    cache: "no-store",
    credentials: "same-origin",
  });
  const data = (await response.json()) as ApiResponse;
  if (!response.ok) throw new Error(data.message || "Хүсэлт амжилтгүй боллоо.");
  return data.monita;
}

const gold = "#f7ca75";
const muted = "#c6d0e0";

const primaryButtonSx: SxProps<Theme> = {
  width: "100%",
  maxWidth: 340,
  minHeight: 54,
  borderRadius: "12px",
  textTransform: "none",
  fontWeight: 750,
  fontSize: 15,
  color: "#34220d",
  background: "linear-gradient(105deg,#ffe098,#efb95d)",
  boxShadow: "0 8px 26px #efb95d2b",
  "&:hover": { background: "linear-gradient(105deg,#ffe7b2,#f4c56f)" },
  "&.Mui-disabled": { color: "#34220d", opacity: 0.7, cursor: "wait" },
};

const ribbonSx: SxProps<Theme> = {
  position: "absolute",
  top: 0,
  bottom: 0,
  left: "50%",
  width: 27,
  transform: "translateX(-50%)",
  background: "linear-gradient(90deg,#e9ad4f,#ffe19a 50%,#ebaf55)",
};

const bowSx = {
  position: "absolute",
  bottom: 30,
  width: 49,
  height: 31,
  boxSizing: "border-box",
  border: `9px solid ${gold}`,
} as const;

export default function MonitaPage() {
  const [stage, setStage] = useState<Stage>("loading");
  const [monita, setMonita] = useState<Monita | null>(null);
  const [error, setError] = useState("");
  const [loadVersion, setLoadVersion] = useState(0);
  const drawingRef = useRef(false);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    let alive = true;
    requestMonita("GET")
      .then((person) => {
        if (!alive) return;
        setMonita(person);
        setStage(person ? "revealed" : "idle");
      })
      .catch((err) => {
        if (!alive) return;
        setError(
          err instanceof Error ? err.message : "Мэдээлэл авахад алдаа гарлаа.",
        );
        setStage("unavailable");
      });
    return () => {
      alive = false;
    };
  }, [loadVersion]);

  async function drawMonita() {
    if (stage !== "idle" || drawingRef.current) return;
    drawingRef.current = true;
    setError("");
    setStage("drawing");
    try {
      const [person] = await Promise.all([
        requestMonita("POST"),
        wait(reduceMotion ? 0 : 1800),
      ]);
      if (!person) throw new Error("Одоогоор сугалсан хүн олдсонгүй.");
      setStage("opening");
      await wait(reduceMotion ? 0 : 720);
      setMonita(person);
      setStage("revealed");
      if (!reduceMotion) {
        void confetti({
          particleCount: 155,
          spread: 95,
          startVelocity: 40,
          origin: { y: 0.56 },
          colors: ["#f7ca75", "#e34d65", "#ffffff", "#718bff"],
          disableForReducedMotion: true,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Сугалахад алдаа гарлаа.");
      setStage("idle");
    } finally {
      drawingRef.current = false;
    }
  }

  function resetDemo() {
    if (!DEMO_MODE) return;
    localStorage.removeItem(STORAGE_KEY);
    setMonita(null);
    setError("");
    setStage("idle");
  }

  const busy = stage === "drawing" || stage === "opening";
  const revealed = stage === "revealed" && monita;
  const initial = monita?.firstname.trim().charAt(0).toUpperCase() || "M";

  const statusLabel =
    stage === "loading"
      ? "Уншиж байна"
      : revealed
        ? "Сугалсан"
        : stage === "unavailable"
          ? "Түр боломжгүй"
          : busy
            ? "Сугалж байна"
            : "Сугалаагүй";

  return (
    <Box
      component="main"
      sx={{
        width: "100%",
        flex: 1,
        minWidth: 0,
        p: { xs: 2, md: 4.5 },
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={2}
        sx={{
          mb: 3,
          alignItems: { xs: "flex-start", sm: "center" },
          justifyContent: "space-between",
        }}
      >
        <Box>
          <Typography
            variant="h4"
            component="h1"
            sx={{
              fontWeight: 750,
              fontSize: { xs: 26, md: 30 },
              letterSpacing: "-0.6px",
            }}
          >
            My Monita
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Өөрийн сугалсан хүний мэдээллийг харах.
          </Typography>
        </Box>
        <Chip
          label={statusLabel}
          size="small"
          color={revealed ? "success" : "warning"}
          variant="filled"
          sx={{
            fontWeight: 650,
            borderRadius: "20px",
            alignSelf: { xs: "flex-start", sm: "center" },
          }}
        />
      </Stack>

      <Paper
        component="section"
        elevation={0}
        aria-busy={busy || stage === "loading"}
        sx={{
          width: "100%",
          boxSizing: "border-box",
          position: "relative",
          isolation: "isolate",
          overflow: "hidden",
          display: "grid",
          placeItems: "center",
          minHeight: { xs: 490, md: "max(560px, calc(100dvh - 240px))" },
          borderRadius: "18px",
          px: { xs: 2, sm: 4 },
          py: { xs: 4, md: 5 },
          color: "#f8fafc",
          border: "1px solid #34415b",
          background:
            "radial-gradient(ellipse at 50% 0%, #344769 0%, #1b2a42 40%, #131d30 100%)",
          boxShadow: "0 18px 45px rgba(15,23,42,.14)",
          "@keyframes monitaTwinkle": {
            "0%,100%": { opacity: 0.22 },
            "50%": { opacity: 0.9 },
          },
        }}
      >
        <Box
          aria-hidden="true"
          sx={{
            position: "absolute",
            zIndex: -1,
            width: 360,
            height: 360,
            borderRadius: "50%",
            bgcolor: "#d8a34c",
            opacity: 0.11,
            filter: "blur(70px)",
            top: 0,
            left: "50%",
            transform: "translateX(-50%)",
            pointerEvents: "none",
          }}
        />
        <Box
          aria-hidden="true"
          sx={{
            position: "absolute",
            inset: 0,
            zIndex: -1,
            pointerEvents: "none",
          }}
        >
          {Array.from({ length: 30 }, (_, i) => (
            <Box
              key={i}
              sx={{
                position: "absolute",
                width: i % 4 ? 3 : 5,
                height: i % 4 ? 3 : 5,
                left: `${(i * 37 + 9) % 100}%`,
                top: `${(i * 23 + 11) % 100}%`,
                borderRadius: "50%",
                bgcolor: "#f7d591",
                boxShadow: "0 0 8px #f7d591",
                animation: reduceMotion
                  ? "none"
                  : `monitaTwinkle 3.5s ease-in-out ${i * 0.17}s infinite`,
                opacity: 0.5,
              }}
            />
          ))}
        </Box>

        <Box
          sx={{
            width: "100%",
            maxWidth: 560,
            minWidth: 0,
            position: "relative",
            zIndex: 1,
            textAlign: "center",
          }}
        >
          <AnimatePresence mode="wait">
            {stage === "loading" ? (
              <motion.div
                key="loading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <Stack spacing={2} sx={{ alignItems: "center" }}>
                  <CircularProgress size={36} sx={{ color: gold }} />
                  <Typography variant="h6" sx={{ fontWeight: 650 }}>
                    Мэдээлэл уншиж байна...
                  </Typography>
                </Stack>
              </motion.div>
            ) : stage === "unavailable" ? (
              <motion.div
                key="unavailable"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <Stack spacing={2} sx={{ alignItems: "center" }}>
                  <Typography variant="h5" sx={{ fontWeight: 700 }}>
                    Мэдээлэл авах боломжгүй байна
                  </Typography>
                  <Alert
                    severity="error"
                    sx={{ width: "100%", boxSizing: "border-box" }}
                  >
                    {error}
                  </Alert>
                  <Button
                    variant="contained"
                    disableElevation
                    sx={primaryButtonSx}
                    onClick={() => {
                      setError("");
                      setStage("loading");
                      setLoadVersion((n) => n + 1);
                    }}
                  >
                    Дахин оролдох
                  </Button>
                </Stack>
              </motion.div>
            ) : revealed ? (
              <motion.div
                key="reveal"
                initial={
                  reduceMotion ? false : { opacity: 0, y: 28, scale: 0.9 }
                }
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={
                  reduceMotion
                    ? { duration: 0 }
                    : { type: "spring", stiffness: 170, damping: 20 }
                }
              >
                <Stack spacing={1} sx={{ alignItems: "center" }}>
                  <Chip
                    label="✓  Амжилттай сугаллаа!"
                    sx={{
                      mb: 2,
                      fontWeight: 650,
                      bgcolor: "#16a34a24",
                      color: "#9bf6c8",
                      border: "1px solid #16a34a55",
                    }}
                  />
                  <motion.div
                    initial={reduceMotion ? false : { scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={
                      reduceMotion
                        ? { duration: 0 }
                        : {
                            type: "spring",
                            stiffness: 180,
                            damping: 15,
                            delay: 0.12,
                          }
                    }
                  >
                    <Box
                      sx={{
                        p: "8px",
                        border: "1px solid #f7ca7599",
                        bgcolor: "#f7ca7512",
                        borderRadius: "50%",
                        boxShadow: "0 0 36px #f7ca7522",
                      }}
                    >
                      <Avatar
                        sx={{
                          width: { xs: 92, md: 108 },
                          height: { xs: 92, md: 108 },
                          color: "#ffe1a1",
                          background: "linear-gradient(145deg,#475a78,#29384f)",
                          fontSize: 44,
                          fontWeight: 750,
                        }}
                      >
                        {initial}
                      </Avatar>
                    </Box>
                  </motion.div>
                  <Typography
                    variant="overline"
                    sx={{
                      color: "#e5be77",
                      letterSpacing: "2px",
                      fontWeight: 700,
                      pt: 1,
                    }}
                  >
                    ТАНЫ MONITA
                  </Typography>
                  <Typography
                    component="h2"
                    variant="h3"
                    sx={{
                      fontSize: { xs: 34, md: 48 },
                      lineHeight: 1.1,
                      fontWeight: 800,
                      color: "#fff",
                      overflowWrap: "anywhere",
                    }}
                  >
                    {revealed.firstname}
                  </Typography>
                  <Typography sx={{ color: "#cbd5e1", fontSize: 19 }}>
                    {revealed.lastname}
                  </Typography>
                  {revealed.department_name && (
                    <Typography sx={{ color: "#e2e8f0", fontSize: 16, pt: 1 }}>
                      {revealed.department_name}
                    </Typography>
                  )}
                  {revealed.jop_name && (
                    <Typography variant="body2" sx={{ color: "#aab9ce" }}>
                      {revealed.jop_name}
                    </Typography>
                  )}
                  <Box sx={{ width: "100%", pt: 3, pb: 1 }}>
                    <Divider sx={{ borderColor: "#ffffff21", mb: 2 }} />
                    <Typography variant="body2" sx={{ color: muted }}>
                      🔒 Таны сугалсан хүн зөвхөн танд харагдана.
                    </Typography>
                  </Box>
                  {DEMO_MODE && ALLOW_REDRAW && (
                    <Button
                      variant="outlined"
                      size="small"
                      onClick={resetDemo}
                      sx={{
                        textTransform: "none",
                        color: "#e4bf78",
                        borderColor: "#e4bf7855",
                        borderRadius: "9px",
                        "&:hover": { borderColor: gold, bgcolor: "#f7ca7510" },
                      }}
                    >
                      Загварыг дахин турших
                    </Button>
                  )}
                </Stack>
              </motion.div>
            ) : (
              <motion.div
                key="gift"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22 }}
              >
                <Stack spacing={2} sx={{ alignItems: "center" }}>
                  <motion.div
                    aria-hidden="true"
                    animate={
                      reduceMotion
                        ? {}
                        : stage === "drawing"
                          ? {
                              rotate: [0, -8, 7, -5, 6, 0],
                              y: [0, -8, 0, -14, 0],
                            }
                          : stage === "opening"
                            ? { scale: [1, 1.12, 0.85], opacity: [1, 1, 0] }
                            : { y: [0, -9, 0] }
                    }
                    transition={
                      stage === "opening"
                        ? { duration: 0.7 }
                        : {
                            duration: stage === "drawing" ? 0.6 : 3.4,
                            repeat: reduceMotion ? 0 : Infinity,
                            ease: "easeInOut",
                          }
                    }
                  >
                    <Box
                      sx={{
                        position: "relative",
                        width: 224,
                        height: 202,
                        mb: 1,
                      }}
                    >
                      <Box
                        sx={{
                          position: "absolute",
                          left: 29,
                          right: 29,
                          bottom: 4,
                          height: 13,
                          borderRadius: "50%",
                          bgcolor: "#0005",
                          filter: "blur(5px)",
                        }}
                      />
                      <Box
                        sx={{
                          position: "absolute",
                          width: 148,
                          height: 112,
                          left: 38,
                          bottom: 18,
                          overflow: "hidden",
                          borderRadius: "0 0 10px 10px",
                          background:
                            "linear-gradient(135deg,#e75267,#b22b45 85%)",
                          boxShadow:
                            "inset -8px 0 12px #85213944,0 12px 28px #0003",
                        }}
                      >
                        <Box sx={ribbonSx} />
                      </Box>
                      <Box
                        sx={{
                          position: "absolute",
                          width: 168,
                          height: 90,
                          left: 28,
                          bottom: 118,
                        }}
                      >
                        <motion.div
                          style={{
                            position: "relative",
                            width: "100%",
                            height: "100%",
                          }}
                          animate={
                            stage === "opening" && !reduceMotion
                              ? { y: -115, rotate: 18, opacity: 0 }
                              : { y: 0, rotate: 0, opacity: 1 }
                          }
                          transition={{ duration: 0.65, ease: "easeOut" }}
                        >
                          <Box
                            sx={{
                              ...bowSx,
                              left: 34,
                              borderRadius: "55% 60% 13% 55%",
                              transform: "rotate(28deg)",
                            }}
                          />
                          <Box
                            sx={{
                              ...bowSx,
                              right: 34,
                              borderRadius: "60% 55% 55% 13%",
                              transform: "rotate(-28deg)",
                            }}
                          />
                          <Box
                            sx={{
                              position: "absolute",
                              width: 19,
                              height: 19,
                              bottom: 26,
                              left: "calc(50% - 9px)",
                              bgcolor: "#ffe096",
                              borderRadius: "5px",
                            }}
                          />
                          <Box
                            sx={{
                              position: "absolute",
                              bottom: 0,
                              width: "100%",
                              height: 32,
                              borderRadius: "7px",
                              background:
                                "linear-gradient(110deg,#ff7184,#d23d59)",
                              overflow: "hidden",
                              boxShadow: "0 8px 10px #0003",
                            }}
                          >
                            <Box sx={ribbonSx} />
                          </Box>
                        </motion.div>
                      </Box>
                      <Box
                        sx={{
                          position: "absolute",
                          inset: "25px",
                          pointerEvents: "none",
                          mixBlendMode: "screen",
                        }}
                      >
                        <motion.div
                          style={{
                            width: "100%",
                            height: "100%",
                            background:
                              "radial-gradient(circle,#fff7dd 0%,#ffda7e 15%,transparent 65%)",
                          }}
                          animate={{
                            opacity:
                              stage === "opening" && !reduceMotion
                                ? [0, 1, 0]
                                : 0,
                            scale:
                              stage === "opening" && !reduceMotion
                                ? [0.4, 1.6, 2]
                                : 0.4,
                          }}
                          transition={{ duration: 0.65 }}
                        />
                      </Box>
                    </Box>
                  </motion.div>
                  <Typography
                    component="h2"
                    variant="h4"
                    sx={{
                      fontSize: { xs: 26, md: 34 },
                      fontWeight: 750,
                      color: "#fff",
                    }}
                  >
                    {stage === "drawing"
                      ? "Таны Monita-г хайж байна..."
                      : stage === "opening"
                        ? "Таны Monita бол..."
                        : "Таны Monita хэн бол?"}
                  </Typography>
                  <Typography variant="body1" sx={{ color: muted, pb: 1 }}>
                    {busy
                      ? "Түр хүлээгээрэй."
                      : "Нууц бэлгийн эзнээ олж, баяр баясал бэлэглээрэй."}
                  </Typography>
                  {error && (
                    <Alert
                      severity="error"
                      sx={{ width: "100%", boxSizing: "border-box" }}
                    >
                      {error}
                    </Alert>
                  )}
                  <Button
                    variant="contained"
                    disableElevation
                    onClick={drawMonita}
                    disabled={busy}
                    sx={primaryButtonSx}
                    startIcon={
                      busy ? (
                        <CircularProgress
                          size={18}
                          thickness={5}
                          sx={{ color: "#34220d" }}
                        />
                      ) : (
                        <span aria-hidden="true">🎁</span>
                      )
                    }
                  >
                    {busy ? "Сугалж байна..." : "Monita сугалах"}
                  </Button>
                </Stack>
              </motion.div>
            )}
          </AnimatePresence>
        </Box>
      </Paper>
      {DEMO_MODE && ALLOW_REDRAW && (
        <Typography
          variant="caption"
          color="text.secondary"
          sx={{
            mt: 2,
            display: "block",
            textAlign: "center",
          }}
        >
          Туршилтын горим · Жишээ өгөгдөл ашиглаж байна.
        </Typography>
      )}
    </Box>
  );
}
