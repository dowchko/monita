"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import confetti from "canvas-confetti";
import {
  Alert,
  Box,
  Button,
  ButtonBase,
  Chip,
  CircularProgress,
  Divider,
  LinearProgress,
  Paper,
  Typography,
} from "@mui/material";

const DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === "true";
const DEMO_ALLOW_GIFT = process.env.NEXT_PUBLIC_ALLOW_GIFT !== "false";
const API_URL = "/api/gifts/received";
const DEMO_KEY = "gift-monitor-received-demo-v1";

type ReceivedGift = {
  id: string | number;
  day: number;
  imageUrl: string | null;
  description: string | null;
  sentAt: string | null;
  openedAt: string | null;
  receivedAt: string | null;
};

type ReceivedSchedule = {
  days: number;
  startDate: string | null;
  currentDay: number;
  allowGift: boolean;
  gifts: ReceivedGift[];
};

const wait = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

async function readJson<T>(response: Response): Promise<T> {
  if (
    !(response.headers.get("content-type") || "").includes("application/json")
  ) {
    throw new Error(`API JSON мэдээлэл буцаасангүй (${response.status}).`);
  }
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || "Хүсэлт амжилтгүй боллоо.");
  return data as T;
}

function dateForDay(startDate: string | null, day: number) {
  if (!startDate) return null;
  const date = new Date(`${startDate}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return null;
  date.setUTCDate(date.getUTCDate() + day - 1);
  return new Intl.DateTimeFormat("mn-MN", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function getDemo(): ReceivedSchedule {
  const saved = localStorage.getItem(DEMO_KEY);
  if (saved)
    return {
      ...(JSON.parse(saved) as ReceivedSchedule),
      allowGift: DEMO_ALLOW_GIFT,
    };
  const start = new Date();
  start.setUTCDate(start.getUTCDate() - 2);
  const now = new Date().toISOString();
  return {
    days: 7,
    currentDay: 3,
    startDate: start.toISOString().slice(0, 10),
    allowGift: DEMO_ALLOW_GIFT,
    gifts: [
      {
        id: "demo-1",
        day: 1,
        imageUrl: null,
        description: "Өдрийг сайхан өнгөрүүлээрэй! ☀️",
        sentAt: now,
        openedAt: now,
        receivedAt: now,
      },
      {
        id: "demo-2",
        day: 2,
        imageUrl: null,
        description: null,
        sentAt: now,
        openedAt: null,
        receivedAt: null,
      },
      {
        id: "demo-3",
        day: 3,
        imageUrl: null,
        description: null,
        sentAt: now,
        openedAt: null,
        receivedAt: null,
      },
    ],
  };
}

async function giftAction(
  id: ReceivedGift["id"],
  action: "open" | "receive",
): Promise<ReceivedGift> {
  if (DEMO_MODE) {
    const data = getDemo();
    if (!data.allowGift)
      throw new Error("Бэлэг хүлээн авах боломж түр хаалттай байна.");
    const gift = data.gifts.find((item) => item.id === id);
    if (!gift) throw new Error("Бэлэг олдсонгүй.");
    const now = new Date().toISOString();
    if (action === "receive" && !gift.openedAt)
      throw new Error("Эхлээд бэлгээ нээнэ үү.");
    const updated: ReceivedGift =
      action === "open"
        ? {
            ...gift,
            openedAt: gift.openedAt || now,
            description:
              gift.description || "Таны өдрийг илүү гоё болгох бэлэг! 🎁✨",
          }
        : { ...gift, receivedAt: gift.receivedAt || now };
    localStorage.setItem(
      DEMO_KEY,
      JSON.stringify({
        ...data,
        gifts: data.gifts.map((item) => (item.id === id ? updated : item)),
      }),
    );
    return updated;
  }
  // Authenticated server checks recipient, day, allowGift and current state.
  const result = await readJson<{ gift: ReceivedGift }>(
    await fetch(`${API_URL}/${encodeURIComponent(String(id))}/${action}`, {
      method: "POST",
      credentials: "same-origin",
    }),
  );
  return result.gift;
}

export default function GiftsReceivedPage() {
  const [schedule, setSchedule] = useState<ReceivedSchedule | null>(null);
  const [selectedDay, setSelectedDay] = useState(1);
  const [loading, setLoading] = useState(true);
  const [opening, setOpening] = useState(false);
  const [receiving, setReceiving] = useState(false);
  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState("");
  const [reload, setReload] = useState(0);
  const [freshRevealId, setFreshRevealId] = useState<string | number | null>(
    null,
  );
  const lock = useRef(false);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    async function loadSchedule() {
      setLoading(true);
      setLoadError("");
      try {
        const data = DEMO_MODE
          ? getDemo()
          : await readJson<ReceivedSchedule>(
              await fetch(API_URL, {
                cache: "no-store",
                credentials: "same-origin",
                signal: controller.signal,
              }),
            );
        if (
          !Number.isInteger(data.days) ||
          data.days < 1 ||
          !Number.isInteger(data.currentDay) ||
          typeof data.allowGift !== "boolean" ||
          !Array.isArray(data.gifts)
        ) {
          throw new Error("Бэлэгний мэдээллийн бүтэц буруу байна.");
        }
        if (!active) return;
        setSchedule(data);
        setSelectedDay(Math.min(data.days, Math.max(data.currentDay, 1)));
      } catch (err) {
        if (active)
          setLoadError(
            err instanceof Error
              ? err.message
              : "Мэдээлэл авахад алдаа гарлаа.",
          );
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadSchedule();
    return () => {
      active = false;
      controller.abort();
    };
  }, [reload]);

  const dayItems = useMemo(() => {
    if (!schedule) return [];
    return Array.from({ length: schedule.days }, (_, i) => {
      const day = i + 1;
      return {
        day,
        date: dateForDay(schedule.startDate, day),
        gift: schedule.gifts.find((gift) => gift.day === day),
        future: day > schedule.currentDay,
      };
    });
  }, [schedule]);

  const current = dayItems.find((day) => day.day === selectedDay);
  const gift = current?.gift;
  const allowGift = schedule?.allowGift === true;
  const busy = opening || receiving;
  const receivedCount = dayItems.filter((item) =>
    Boolean(item.gift?.receivedAt),
  ).length;
  const newCount = dayItems.filter((item) =>
    Boolean(item.gift && !item.gift.openedAt && !item.future),
  ).length;

  function replaceGift(updated: ReceivedGift) {
    setSchedule((prev) =>
      prev
        ? {
            ...prev,
            gifts: prev.gifts.map((item) =>
              item.id === updated.id ? updated : item,
            ),
          }
        : prev,
    );
  }

  function selectDay(day: number) {
    if (busy) return;
    setSelectedDay(day);
    setError("");
    setNotice("");
    setFreshRevealId(null);
  }

  async function openGift() {
    if (!allowGift || !gift || gift.openedAt || current?.future || lock.current)
      return;
    lock.current = true;
    setError("");
    setOpening(true);
    try {
      const [updated] = await Promise.all([
        giftAction(gift.id, "open"),
        wait(reduceMotion ? 0 : 1350),
      ]);
      if (!updated || updated.id !== gift.id || !updated.openedAt)
        throw new Error("Бэлэг нээсэн мэдээлэл баталгаажаагүй байна.");
      setFreshRevealId(gift.id);
      replaceGift(updated);
      if (!reduceMotion)
        void confetti({
          particleCount: 100,
          spread: 80,
          origin: { y: 0.56 },
          colors: ["#f7ca75", "#eb6680", "#ffffff", "#8ca6ff"],
          disableForReducedMotion: true,
        });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Бэлэг нээхэд алдаа гарлаа.",
      );
    } finally {
      setOpening(false);
      lock.current = false;
    }
  }

  async function receiveGift() {
    if (
      !allowGift ||
      !gift?.openedAt ||
      gift.receivedAt ||
      current?.future ||
      lock.current
    )
      return;
    lock.current = true;
    setError("");
    setReceiving(true);
    try {
      const updated = await giftAction(gift.id, "receive");
      if (!updated || updated.id !== gift.id || !updated.receivedAt)
        throw new Error("Хүлээн авсан төлөв баталгаажаагүй байна.");
      replaceGift(updated);
      setNotice("Бэлгээ амжилттай хүлээн авлаа!");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Бэлэг баталгаажуулахад алдаа гарлаа.",
      );
    } finally {
      setReceiving(false);
      lock.current = false;
    }
  }

  return (
    <Box
      component="main"
      sx={{
        flex: 1,
        width: "100%",
        minWidth: 0,
        boxSizing: "border-box",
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
          <Typography
            variant="h1"
            component="h1"
            sx={{ fontSize: { xs: 26, md: 30 }, fontWeight: 750 }}
          >
            Gifts received
          </Typography>
          <Typography color="text.secondary">
            Monita-гаасаа ирсэн бэлгүүдээ нээж, хүлээн аваарай.
          </Typography>
        </Box>
        {DEMO_MODE && (
          <Chip label="Туршилтын горим" variant="outlined" size="small" />
        )}
      </Box>

      {loading ? (
        <Paper
          variant="outlined"
          sx={{
            minHeight: 220,
            display: "grid",
            placeItems: "center",
            borderRadius: 3,
          }}
        >
          <CircularProgress />
        </Paper>
      ) : loadError ? (
        <Alert
          severity="error"
          action={
            <Button
              size="small"
              color="inherit"
              onClick={() => setReload((n) => n + 1)}
            >
              Дахин оролдох
            </Button>
          }
        >
          {loadError}
        </Alert>
      ) : (
        schedule && (
          <>
            <Paper
              variant="outlined"
              sx={{ p: { xs: 2, md: 3 }, borderRadius: 3 }}
            >
              <Box
                sx={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 2,
                  justifyContent: "space-between",
                  alignItems: "center",
                  mb: 2,
                }}
              >
                <Box>
                  <Typography color="text.secondary" variant="body2">
                    Хүлээн авсан бэлэг
                  </Typography>
                  <Typography
                    sx={{
                      fontSize: 28,
                      fontWeight: 750,
                      color: "success.main",
                    }}
                  >
                    {receivedCount} / {schedule.days}{" "}
                    <Typography
                      component="span"
                      sx={{ fontSize: 15, color: "text.secondary" }}
                    >
                      өдөр
                    </Typography>
                  </Typography>
                </Box>
                {newCount > 0 && (
                  <Chip
                    color="primary"
                    label={`${newCount} шинэ бэлэг`}
                    sx={{ fontWeight: 650 }}
                  />
                )}
              </Box>
              <LinearProgress
                variant="determinate"
                color="success"
                value={(receivedCount / schedule.days) * 100}
                sx={{ height: 7, borderRadius: "10px" }}
              />
            </Paper>

            {!allowGift && (
              <Alert severity="info">
                Одоогоор шинэ бэлэг нээж, хүлээн авах боломж түр хаалттай байна.
              </Alert>
            )}

            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: {
                  xs: "repeat(2,minmax(0,1fr))",
                  sm: "repeat(3,minmax(0,1fr))",
                  lg: "repeat(auto-fit,minmax(128px,1fr))",
                },
                gap: { xs: 1.25, md: 1.5 },
              }}
            >
              {dayItems.map((item) => {
                const selected = item.day === selectedDay;
                const label = item.gift?.receivedAt
                  ? "Хүлээн авсан"
                  : item.gift?.openedAt
                    ? "Нээсэн"
                    : item.future
                      ? "Хүлээгдэж буй"
                      : item.gift
                        ? allowGift
                          ? "Шинэ бэлэг"
                          : "Түгжээтэй"
                        : "Бэлэг ирээгүй";
                return (
                  <ButtonBase
                    key={item.day}
                    disabled={busy}
                    aria-pressed={selected}
                    onClick={() => selectDay(item.day)}
                    sx={{
                      display: "flex",
                      flexDirection: "column",
                      textAlign: "left",
                      alignItems: "flex-start",
                      justifyContent: "space-between",
                      gap: 1,
                      minWidth: 0,
                      minHeight: 118,
                      p: 2,
                      border: "1px solid",
                      borderRadius: 3,
                      borderColor: selected ? "primary.main" : "divider",
                      color: selected ? "primary.main" : "text.primary",
                      bgcolor: selected
                        ? "action.selected"
                        : "background.paper",
                      boxShadow: selected
                        ? "inset 0 0 0 1px currentColor"
                        : "none",
                      "&:hover": { bgcolor: "action.hover" },
                      "&:focus-visible": {
                        outline: "2px solid",
                        outlineOffset: 3,
                        outlineColor: "primary.main",
                      },
                    }}
                  >
                    <Box>
                      <Typography
                        sx={{
                          fontSize: 12,
                          fontWeight: 600,
                          color: "text.secondary",
                        }}
                      >
                        ӨДӨР
                      </Typography>
                      <Typography
                        sx={{ fontSize: 22, fontWeight: 750, lineHeight: 1.2 }}
                      >
                        {String(item.day).padStart(2, "0")}
                      </Typography>
                      {item.date && (
                        <Typography variant="caption" color="text.secondary">
                          {item.date}
                        </Typography>
                      )}
                    </Box>
                    <Chip
                      size="small"
                      label={label}
                      color={
                        item.gift?.receivedAt
                          ? "success"
                          : item.gift?.openedAt
                            ? "warning"
                            : item.gift && allowGift && !item.future
                              ? "primary"
                              : "default"
                      }
                      sx={{ maxWidth: "100%", fontWeight: 600 }}
                    />
                  </ButtonBase>
                );
              })}
            </Box>

            {current && (
              <Paper
                variant="outlined"
                sx={{ p: { xs: 2, md: 3 }, borderRadius: 3 }}
              >
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    flexWrap: "wrap",
                    gap: 2,
                    mb: 2,
                  }}
                >
                  <Box>
                    <Typography
                      variant="h5"
                      sx={{ fontSize: 21, fontWeight: 700 }}
                    >
                      Өдөр {current.day} — Ирсэн бэлэг
                    </Typography>
                    {current.date && (
                      <Typography color="text.secondary" variant="body2">
                        {current.date}
                      </Typography>
                    )}
                  </Box>
                  {gift?.receivedAt && (
                    <Chip color="success" label="✓ Хүлээн авсан" size="small" />
                  )}
                </Box>
                <Divider sx={{ mb: 3 }} />
                {notice && (
                  <Alert severity="success" sx={{ mb: 2 }}>
                    {notice}
                  </Alert>
                )}
                {error && (
                  <Alert severity="error" sx={{ mb: 2 }}>
                    {error}
                  </Alert>
                )}

                {!gift || (current.future && !gift.receivedAt) ? (
                  <Box
                    sx={{
                      py: 7,
                      px: 2,
                      borderRadius: 3,
                      bgcolor: "action.hover",
                      textAlign: "center",
                    }}
                  >
                    <Typography aria-hidden="true" sx={{ fontSize: 48, mb: 1 }}>
                      {current.future ? "🔒" : "🎁"}
                    </Typography>
                    <Typography sx={{ fontWeight: 700, fontSize: 18 }}>
                      {current.future
                        ? "Энэ өдөр хараахан болоогүй байна"
                        : "Одоогоор бэлэг ирээгүй байна"}
                    </Typography>
                    <Typography
                      color="text.secondary"
                      variant="body2"
                      sx={{ mt: 1 }}
                    >
                      Бэлэг ирсэн үед энд харагдана.
                    </Typography>
                  </Box>
                ) : (
                  <AnimatePresence mode="wait">
                    {!gift.openedAt ? (
                      <motion.div
                        key={`closed-${gift.id}`}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                      >
                        <Box
                          sx={{
                            position: "relative",
                            overflow: "hidden",
                            borderRadius: 3,
                            minHeight: 330,
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: 2,
                            px: 3,
                            py: 5,
                            textAlign: "center",
                            background:
                              "radial-gradient(ellipse at 50% 0%,#384d70 0%,#1b2a42 55%,#131d30 100%)",
                            color: "#fff",
                          }}
                        >
                          <motion.div
                            aria-hidden="true"
                            animate={
                              reduceMotion || !opening
                                ? { scale: 1, rotate: 0 }
                                : {
                                    rotate: [0, -12, 12, -8, 8, 0],
                                    scale: [1, 1.12, 1, 1.22, 1],
                                  }
                            }
                            transition={
                              opening && !reduceMotion
                                ? { duration: 0.65, repeat: Infinity }
                                : { duration: 0.2 }
                            }
                          >
                            <Typography
                              sx={{
                                fontSize: { xs: 75, md: 100 },
                                lineHeight: 1.2,
                                filter: "drop-shadow(0 10px 20px #0005)",
                              }}
                            >
                              {allowGift ? "🎁" : "🔒"}
                            </Typography>
                          </motion.div>
                          <Typography
                            variant="h5"
                            sx={{ fontWeight: 750, color: "#fff" }}
                          >
                            {opening
                              ? "Таны бэлэг нээгдэж байна..."
                              : allowGift
                                ? "Танд шинэ бэлэг ирлээ!"
                                : "Бэлэг нээх боломжгүй байна"}
                          </Typography>
                          <Typography variant="body2" sx={{ color: "#c6d0e0" }}>
                            {allowGift
                              ? "Таны Monita-гаас ирсэн сюрпризийг нээгээрэй."
                              : "Зөвшөөрөл идэвхжсэн үед бэлгээ нээнэ."}
                          </Typography>
                          <Button
                            variant="contained"
                            disableElevation
                            disabled={!allowGift || opening}
                            onClick={openGift}
                            startIcon={
                              opening ? (
                                <CircularProgress size={18} color="inherit" />
                              ) : undefined
                            }
                            sx={{
                              mt: 1,
                              minWidth: 220,
                              minHeight: 48,
                              borderRadius: "12px",
                              textTransform: "none",
                              fontWeight: 750,
                              color: "#34220d",
                              background:
                                "linear-gradient(105deg,#ffe098,#efb95d)",
                              "&:hover": {
                                background:
                                  "linear-gradient(105deg,#ffe7b2,#f4c56f)",
                              },
                              "&.Mui-disabled": {
                                color: "#34220d",
                                opacity: 0.65,
                              },
                            }}
                          >
                            {opening ? "Нээж байна..." : "Бэлэг нээх"}
                          </Button>
                        </Box>
                      </motion.div>
                    ) : (
                      <motion.div
                        key={`opened-${gift.id}`}
                        initial={
                          freshRevealId === gift.id && !reduceMotion
                            ? { opacity: 0, scale: 0.94, y: 15 }
                            : false
                        }
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        transition={
                          reduceMotion
                            ? { duration: 0 }
                            : { type: "spring", stiffness: 170, damping: 20 }
                        }
                      >
                        <Box
                          sx={{
                            display: "grid",
                            gridTemplateColumns: {
                              xs: "1fr",
                              md: "minmax(0,1fr) minmax(0,1fr)",
                            },
                            gap: 3,
                            alignItems: "start",
                          }}
                        >
                          {gift.imageUrl ? (
                            <Box
                              component="img"
                              src={gift.imageUrl}
                              alt={`${gift.day}-р өдрийн Monita бэлэг`}
                              sx={{
                                width: "100%",
                                height: { xs: 240, md: 340 },
                                objectFit: "contain",
                                bgcolor: "action.hover",
                                borderRadius: 3,
                              }}
                            />
                          ) : (
                            <Box
                              sx={{
                                height: { xs: 200, md: 340 },
                                borderRadius: 3,
                                bgcolor: "action.hover",
                                display: "grid",
                                placeItems: "center",
                                textAlign: "center",
                                p: 2,
                              }}
                            >
                              <Box>
                                <Typography
                                  aria-hidden="true"
                                  sx={{ fontSize: 64 }}
                                >
                                  🎁
                                </Typography>
                                <Typography
                                  variant="body2"
                                  color="text.secondary"
                                >
                                  {DEMO_MODE
                                    ? "Туршилтын бэлэг"
                                    : "Зураг оруулаагүй"}
                                </Typography>
                              </Box>
                            </Box>
                          )}
                          <Box
                            sx={{
                              display: "flex",
                              flexDirection: "column",
                              alignItems: "flex-start",
                              gap: 2,
                              minWidth: 0,
                            }}
                          >
                            <Chip
                              label={
                                gift.receivedAt
                                  ? "Хүлээн авсан"
                                  : "Нээсэн бэлэг"
                              }
                              color={gift.receivedAt ? "success" : "primary"}
                              size="small"
                            />
                            <Typography variant="h5" sx={{ fontWeight: 750 }}>
                              Таны Monita-гаас 💛
                            </Typography>
                            <Typography
                              sx={{
                                whiteSpace: "pre-wrap",
                                overflowWrap: "anywhere",
                                lineHeight: 1.7,
                              }}
                            >
                              {gift.description || "Тайлбар үлдээгээгүй байна."}
                            </Typography>
                            {gift.receivedAt ? (
                              <Alert
                                severity="success"
                                sx={{ width: "100%", boxSizing: "border-box" }}
                              >
                                Та энэ бэлгийг хүлээн авсан.
                              </Alert>
                            ) : (
                              <Button
                                variant="contained"
                                color="success"
                                disableElevation
                                onClick={receiveGift}
                                disabled={!allowGift || receiving}
                                startIcon={
                                  receiving ? (
                                    <CircularProgress
                                      size={18}
                                      color="inherit"
                                    />
                                  ) : undefined
                                }
                                sx={{
                                  minHeight: 46,
                                  minWidth: 180,
                                  width: { xs: "100%", sm: "auto" },
                                  borderRadius: 2,
                                  textTransform: "none",
                                  fontWeight: 650,
                                }}
                              >
                                {receiving
                                  ? "Баталгаажуулж байна..."
                                  : "✓ Хүлээн авлаа"}
                              </Button>
                            )}
                          </Box>
                        </Box>
                      </motion.div>
                    )}
                  </AnimatePresence>
                )}
              </Paper>
            )}
          </>
        )
      )}
    </Box>
  );
}
