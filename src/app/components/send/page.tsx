"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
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
  TextField,
  Typography,
} from "@mui/material";

const DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === "true";
const API_URL = "/api/gifts/sent";
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const MAX_DESCRIPTION_LENGTH = 1000;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

type SentGift = {
  id: number | string;
  day: number;
  imageUrl: string;
  description: string;
  sentAt: string;
};

type GiftSchedule = {
  days: number;
  startDate: string | null; // YYYY-MM-DD (event's local calendar date)
  currentDay: number; // 0 before start; server calculates using event timezone
  gifts: SentGift[];
  monita?: { firstname: string; lastname: string } | null;
};

type Draft = { image: File | null; description: string };
const EMPTY_DRAFT: Draft = { image: null, description: "" };

async function readJson<T>(response: Response): Promise<T> {
  const type = response.headers.get("content-type") || "";
  if (!type.includes("application/json")) {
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

function createDemoSchedule(): GiftSchedule {
  const start = new Date();
  start.setUTCDate(start.getUTCDate() - 2);
  return {
    days: 7,
    currentDay: 3,
    startDate: start.toISOString().slice(0, 10),
    gifts: [],
    monita: { firstname: "Дашдорж", lastname: "Бат" },
  };
}

function readImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Зураг унших боломжгүй байна."));
    reader.readAsDataURL(file);
  });
}

export default function GiftsSentPage() {
  const [schedule, setSchedule] = useState<GiftSchedule | null>(null);
  const [selectedDay, setSelectedDay] = useState(1);
  const [drafts, setDrafts] = useState<Record<number, Draft>>({});
  const [preview, setPreview] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reload, setReload] = useState(0);
  const fileInput = useRef<HTMLInputElement>(null);
  const sendLock = useRef(false);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    async function loadSchedule() {
      setLoading(true);
      setLoadError("");
      try {
        const result = DEMO_MODE
          ? createDemoSchedule()
          : await readJson<GiftSchedule>(
              await fetch(API_URL, {
                cache: "no-store",
                credentials: "same-origin",
                signal: controller.signal,
              }),
            );
        if (
          !Number.isInteger(result.days) ||
          result.days < 1 ||
          !Number.isInteger(result.currentDay) ||
          !Array.isArray(result.gifts)
        ) {
          throw new Error("Өдрийн мэдээллийн бүтэц буруу байна.");
        }
        if (!active) return;
        setSchedule(result);
        const available = Math.min(Math.max(result.currentDay, 1), result.days);
        setSelectedDay(available);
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
    // The DB's days value determines how many cards are rendered.
    return Array.from({ length: schedule.days }, (_, i) => {
      const day = i + 1;
      return {
        day,
        date: dateForDay(schedule.startDate, day),
        gift: schedule.gifts.find((item) => item.day === day),
        locked: day > schedule.currentDay,
      };
    });
  }, [schedule]);

  const current = dayItems.find((item) => item.day === selectedDay);
  const draft = drafts[selectedDay] || EMPTY_DRAFT;
  const image = draft.image;
  const sentCount = dayItems.filter((day) => Boolean(day.gift)).length;

  useEffect(() => {
    if (!image) {
      setPreview("");
      return;
    }
    const url = URL.createObjectURL(image);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [image]);

  function updateDraft(update: Partial<Draft>) {
    setDrafts((prev) => ({
      ...prev,
      [selectedDay]: { ...(prev[selectedDay] || EMPTY_DRAFT), ...update },
    }));
    setError("");
  }

  function selectDay(day: number) {
    if (sending) return;
    setSelectedDay(day);
    setError("");
    setNotice("");
  }

  function chooseImage(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!IMAGE_TYPES.includes(file.type)) {
      setError("JPG, PNG эсвэл WEBP зураг сонгоно уу.");
      return;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      setError("Зургийн хэмжээ 5 MB-аас их байж болохгүй.");
      return;
    }
    updateDraft({ image: file });
  }

  async function handleSend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      sendLock.current ||
      !schedule ||
      !current ||
      current.locked ||
      current.gift
    )
      return;
    if (!draft.image || !draft.description.trim()) {
      setError("Зураг болон тайлбар хоёуланг оруулна уу.");
      return;
    }
    if (draft.description.trim().length > MAX_DESCRIPTION_LENGTH) {
      setError("Тайлбар хэт урт байна.");
      return;
    }
    const day = current.day;
    const description = draft.description.trim();
    const file = draft.image;
    sendLock.current = true;
    setSending(true);
    setError("");
    setNotice("");
    try {
      let gift: SentGift;
      if (DEMO_MODE) {
        gift = {
          id: `demo-${day}`,
          day,
          description,
          imageUrl: await readImage(file),
          sentAt: new Date().toISOString(),
        };
      } else {
        const form = new FormData();
        form.append("day", String(day));
        form.append("description", description);
        form.append("image", file);
        const result = await readJson<{ gift: SentGift }>(
          await fetch(API_URL, {
            method: "POST",
            body: form,
            credentials: "same-origin",
          }),
        );
        gift = result.gift;
      }
      if (!gift || gift.day !== day)
        throw new Error("Илгээсэн бэлгийн хариу буруу байна.");
      setSchedule((prev) =>
        prev
          ? {
              ...prev,
              gifts: [...prev.gifts.filter((item) => item.day !== day), gift],
            }
          : prev,
      );
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[day];
        return next;
      });
      setNotice(
        DEMO_MODE
          ? "Туршилтын бэлгийг хадгаллаа."
          : "Бэлгээ амжилттай илгээлээ.",
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Бэлэг илгээхэд алдаа гарлаа.",
      );
    } finally {
      setSending(false);
      sendLock.current = false;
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
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <Box>
          <Typography
            variant="h1"
            component="h1"
            sx={{ fontSize: { xs: 26, md: 30 }, fontWeight: 750 }}
          >
            Gifts sent
          </Typography>
          <Typography color="text.secondary">
            Monita-даа өгсөн бэлгээ өдөр бүр бүртгээрэй.
          </Typography>
        </Box>
        {DEMO_MODE && (
          <Chip label="Туршилтын горим" size="small" variant="outlined" />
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
              color="inherit"
              size="small"
              onClick={() => setReload((v) => v + 1)}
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
              sx={{
                p: { xs: 2, md: 3 },
                borderRadius: 3,
                bgcolor: "background.paper",
              }}
            >
              <Box
                sx={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 2,
                  alignItems: "center",
                  justifyContent: "space-between",
                  mb: 2,
                }}
              >
                <Box>
                  <Typography color="text.secondary" variant="body2">
                    Илгээсэн бэлэг
                  </Typography>
                  <Typography
                    component="div"
                    sx={{
                      fontSize: 28,
                      fontWeight: 750,
                      color: "primary.main",
                    }}
                  >
                    {sentCount} / {schedule.days}{" "}
                    <Typography
                      component="span"
                      sx={{
                        fontSize: 15,
                        fontWeight: 500,
                        color: "text.secondary",
                      }}
                    >
                      өдөр
                    </Typography>
                  </Typography>
                </Box>
                {schedule.monita && (
                  <Box sx={{ textAlign: { xs: "left", sm: "right" } }}>
                    <Typography color="text.secondary" variant="body2">
                      Таны Monita
                    </Typography>
                    <Typography sx={{ fontWeight: 650 }}>
                      {schedule.monita.firstname} {schedule.monita.lastname}
                    </Typography>
                  </Box>
                )}
              </Box>
              <LinearProgress
                variant="determinate"
                value={(sentCount / schedule.days) * 100}
                sx={{
                  height: 7,
                  borderRadius: "10px",
                  bgcolor: "action.hover",
                }}
              />
            </Paper>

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
              {dayItems.map(({ day, date, gift, locked }) => {
                const selected = day === selectedDay;
                return (
                  <ButtonBase
                    key={day}
                    disabled={sending}
                    onClick={() => selectDay(day)}
                    aria-pressed={selected}
                    sx={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "flex-start",
                      textAlign: "left",
                      justifyContent: "space-between",
                      gap: 1,
                      minWidth: 0,
                      minHeight: 118,
                      p: 2,
                      borderRadius: 3,
                      border: "1px solid",
                      borderColor: selected ? "primary.main" : "divider",
                      bgcolor: selected
                        ? "action.selected"
                        : "background.paper",
                      boxShadow: selected
                        ? "inset 0 0 0 1px currentColor"
                        : "none",
                      color: selected ? "primary.main" : "text.primary",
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
                        sx={{ fontSize: 22, lineHeight: 1.2, fontWeight: 750 }}
                      >
                        {String(day).padStart(2, "0")}
                      </Typography>
                      {date && (
                        <Typography color="text.secondary" variant="caption">
                          {date}
                        </Typography>
                      )}
                    </Box>
                    <Chip
                      size="small"
                      label={
                        gift
                          ? "Илгээсэн"
                          : locked
                            ? "Хүлээгдэж буй"
                            : day === schedule.currentDay
                              ? "Өнөөдөр"
                              : "Илгээгээгүй"
                      }
                      color={
                        gift
                          ? "success"
                          : locked
                            ? "default"
                            : day === schedule.currentDay
                              ? "primary"
                              : "warning"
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
                sx={{
                  p: { xs: 2, md: 3 },
                  borderRadius: 3,
                  bgcolor: "background.paper",
                }}
              >
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: 2,
                    alignItems: "center",
                    mb: 2,
                  }}
                >
                  <Box>
                    <Typography
                      variant="h5"
                      sx={{ fontWeight: 700, fontSize: 21 }}
                    >
                      Өдөр {current.day} —{" "}
                      {current.gift ? "Илгээсэн бэлэг" : "Бэлэг илгээх"}
                    </Typography>
                    {current.date && (
                      <Typography color="text.secondary" variant="body2">
                        {current.date}
                      </Typography>
                    )}
                  </Box>
                  {current.gift && (
                    <Chip
                      label="Амжилттай илгээсэн"
                      color="success"
                      size="small"
                    />
                  )}
                </Box>
                <Divider sx={{ mb: 3 }} />
                {notice && (
                  <Alert severity="success" sx={{ mb: 2 }}>
                    {notice}
                  </Alert>
                )}
                {current.gift ? (
                  <Box
                    sx={{
                      display: "grid",
                      gridTemplateColumns: {
                        xs: "1fr",
                        md: "minmax(0, 1fr) minmax(0, 1fr)",
                      },
                      gap: 3,
                    }}
                  >
                    <Box
                      component="img"
                      src={current.gift.imageUrl}
                      alt={`${current.day}-р өдрийн өгсөн бэлэг`}
                      sx={{
                        width: "100%",
                        height: { xs: 240, md: 330 },
                        objectFit: "contain",
                        bgcolor: "action.hover",
                        borderRadius: 2,
                      }}
                    />
                    <Box sx={{ minWidth: 0 }}>
                      <Typography sx={{ fontWeight: 700, mb: 1 }}>
                        Тайлбар
                      </Typography>
                      <Typography
                        sx={{
                          whiteSpace: "pre-wrap",
                          overflowWrap: "anywhere",
                        }}
                      >
                        {current.gift.description}
                      </Typography>
                      <Typography
                        color="text.secondary"
                        variant="caption"
                        sx={{ display: "block", mt: 2 }}
                      >
                        {new Date(current.gift.sentAt).toLocaleString("mn-MN", {
                          timeZone: "Asia/Ulaanbaatar",
                        })}
                      </Typography>
                    </Box>
                  </Box>
                ) : current.locked ? (
                  <Alert severity="info">
                    Энэ өдрийн бэлэг илгээх хугацаа хараахан болоогүй байна.
                  </Alert>
                ) : (
                  <Box
                    component="form"
                    onSubmit={handleSend}
                    sx={{ display: "flex", flexDirection: "column", gap: 3 }}
                  >
                    <Box
                      sx={{
                        display: "grid",
                        gridTemplateColumns: {
                          xs: "1fr",
                          md: "minmax(0,1fr) minmax(0,1fr)",
                        },
                        gap: 3,
                      }}
                    >
                      <Box sx={{ minWidth: 0 }}>
                        <Typography sx={{ fontWeight: 650, mb: 1 }}>
                          Бэлэгний зураг
                        </Typography>
                        <input
                          ref={fileInput}
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={chooseImage}
                          hidden
                          disabled={sending}
                        />
                        <Box
                          sx={{
                            position: "relative",
                            overflow: "hidden",
                            display: "flex",
                            flexDirection: "column",
                            justifyContent: "center",
                            alignItems: "center",
                            gap: 1.5,
                            border: "1.5px dashed",
                            borderColor: "divider",
                            borderRadius: 3,
                            minHeight: 260,
                            bgcolor: "action.hover",
                            p: 2,
                          }}
                        >
                          {preview && image ? (
                            <>
                              <Box
                                component="img"
                                src={preview}
                                alt="Сонгосон бэлэгний зураг"
                                sx={{
                                  width: "100%",
                                  height: 230,
                                  objectFit: "contain",
                                  borderRadius: 2,
                                }}
                              />
                              <Typography
                                variant="caption"
                                sx={{
                                  maxWidth: "100%",
                                  overflowWrap: "anywhere",
                                }}
                              >
                                {image.name}
                              </Typography>
                              <Box
                                sx={{
                                  display: "flex",
                                  flexWrap: "wrap",
                                  gap: 1,
                                  justifyContent: "center",
                                }}
                              >
                                <Button
                                  variant="outlined"
                                  size="small"
                                  disabled={sending}
                                  onClick={() => fileInput.current?.click()}
                                  sx={{ textTransform: "none" }}
                                >
                                  Зураг солих
                                </Button>
                                <Button
                                  color="error"
                                  size="small"
                                  disabled={sending}
                                  onClick={() => updateDraft({ image: null })}
                                  sx={{ textTransform: "none" }}
                                >
                                  Устгах
                                </Button>
                              </Box>
                            </>
                          ) : (
                            <>
                              <Box
                                sx={{
                                  borderRadius: "50%",
                                  bgcolor: "background.paper",
                                  width: 56,
                                  height: 56,
                                  display: "grid",
                                  placeItems: "center",
                                  color: "primary.main",
                                  fontSize: 30,
                                  fontWeight: 400,
                                }}
                              >
                                +
                              </Box>
                              <Typography sx={{ fontWeight: 650 }}>
                                Бэлэгний зургаа сонгоно уу
                              </Typography>
                              <Typography
                                color="text.secondary"
                                variant="caption"
                              >
                                JPG, PNG, WEBP · 5 MB хүртэл
                              </Typography>
                              <Button
                                variant="outlined"
                                disabled={sending}
                                onClick={() => fileInput.current?.click()}
                                sx={{
                                  textTransform: "none",
                                  bgcolor: "background.paper",
                                }}
                              >
                                Зураг сонгох
                              </Button>
                            </>
                          )}
                        </Box>
                      </Box>
                      <Box sx={{ minWidth: 0 }}>
                        <Typography sx={{ fontWeight: 650, mb: 1 }}>
                          Бэлэгний тайлбар
                        </Typography>
                        <TextField
                          fullWidth
                          multiline
                          minRows={8}
                          value={draft.description}
                          disabled={sending}
                          onChange={(event) =>
                            updateDraft({ description: event.target.value })
                          }
                          placeholder="Өнөөдөр ямар бэлэг өгсөн бэ? Monita-даа зориулж бичээрэй..."
                          slotProps={{
                            htmlInput: {
                              maxLength: MAX_DESCRIPTION_LENGTH,
                              "aria-label": "Бэлэгний тайлбар",
                            },
                          }}
                          helperText={`${draft.description.length} / ${MAX_DESCRIPTION_LENGTH}`}
                        />
                      </Box>
                    </Box>
                    {error && <Alert severity="error">{error}</Alert>}
                    <Box sx={{ display: "flex", justifyContent: "flex-end" }}>
                      <Button
                        type="submit"
                        variant="contained"
                        disableElevation
                        disabled={
                          sending || !draft.image || !draft.description.trim()
                        }
                        startIcon={
                          sending ? (
                            <CircularProgress size={18} color="inherit" />
                          ) : undefined
                        }
                        sx={{
                          minWidth: 160,
                          minHeight: 44,
                          borderRadius: 2,
                          width: { xs: "100%", sm: "auto" },
                          textTransform: "none",
                          fontWeight: 650,
                        }}
                      >
                        {sending ? "Илгээж байна..." : "Бэлэг илгээх"}
                      </Button>
                    </Box>
                  </Box>
                )}
              </Paper>
            )}
            {DEMO_MODE && (
              <Typography color="text.secondary" variant="caption">
                Туршилтын өгөгдөл зөвхөн энэ хуудсыг нээлттэй байх хугацаанд
                хадгалагдана.
              </Typography>
            )}
          </>
        )
      )}
    </Box>
  );
}
