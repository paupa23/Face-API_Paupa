"use client";

import { useState, useEffect, useRef } from "react";
import * as faceapi from "face-api.js";

// ── Palette ───────────────────────────────────────────────────────────────────
const M = {
    green: "#8B5CF6",
    greenBright: "#38BDF8",
    greenDim: "#A78BFA",
    greenFaint: "rgba(139,92,246,0.12)",
    greenBorder: "rgba(167,139,250,0.28)",

    greenDark: "#6D28D9",
    greenDarkMid: "#7C3AED",

    error: "#EF4444",
    errorLight: "#FB7185",
    errorFaint: "rgba(239,68,68,0.12)",

    warn: "#F59E0B",
    warnDark: "#FBBF24",

    dark: {
        bg: "#050816",
        card: "rgba(12,16,35,0.72)",
        border: "rgba(167,139,250,0.18)",
        text: "#F8FAFC",
        muted: "rgba(226,232,240,0.62)",
        subtext: "rgba(226,232,240,0.42)",
    },

    light: {
        bg: "#F8FAFC",
        card: "rgba(255,255,255,0.84)",
        border: "rgba(15,23,42,0.10)",
        text: "#0F172A",
        muted: "#64748B",
        subtext: "#94A3B8",
    },
};

// ── Types ─────────────────────────────────────────────────────────────────────
type Theme = "dark" | "light";
type Mode = "login" | "register";

type StatusKey =
    | "idle"
    | "loading_models"
    | "camera_permission"
    | "camera_active"
    | "scanning"
    | "face_detected"
    | "verified"
    | "failed";

type Attempt = {
    success: boolean;
    conf: number;
};

// ── Color helpers ─────────────────────────────────────────────────────────────
function accentColor(s: StatusKey, t: Theme) {
    if (t === "dark") {
        if (s === "loading_models") return M.warnDark;
        if (s === "failed") return M.errorLight;
        if (s === "face_detected") return M.greenBright;
        return M.green;
    }

    if (s === "loading_models") return M.warn;
    if (s === "failed") return M.error;
    if (s === "face_detected") return M.greenDarkMid;
    return M.greenDark;
}

function neonColor(s: StatusKey) {
    if (s === "loading_models") return M.warnDark;
    if (s === "failed") return M.errorLight;
    if (s === "face_detected") return M.greenBright;
    return M.green;
}

const STATUS_META: Record<
    StatusKey,
    {
        label: string;
        sub: string;
        badge: string;
        icon: string;
        pulse: boolean;
    }
> = {
    idle: {
        label: "LISTO PARA EMPEZAR",
        sub: "Activa la cámara para iniciar la verificación facial",
        badge: "STANDBY",
        icon: "◇",
        pulse: false,
    },
    loading_models: {
        label: "PREPARANDO SISTEMA",
        sub: "Cargando modelos de reconocimiento facial...",
        badge: "LOADING",
        icon: "⟳",
        pulse: true,
    },
    camera_permission: {
        label: "PERMISO DE CÁMARA",
        sub: "Acepta el acceso para continuar",
        badge: "ACCESS",
        icon: "◈",
        pulse: false,
    },
    camera_active: {
        label: "CÁMARA ACTIVA",
        sub: "Coloca tu rostro dentro del marco",
        badge: "READY",
        icon: "●",
        pulse: false,
    },
    scanning: {
        label: "ESCANEANDO ROSTRO",
        sub: "Mantente quieto unos segundos",
        badge: "SCAN",
        icon: "◉",
        pulse: true,
    },
    face_detected: {
        label: "ROSTRO DETECTADO",
        sub: "Comparando patrones biométricos...",
        badge: "MATCH",
        icon: "✦",
        pulse: true,
    },
    verified: {
        label: "IDENTIDAD CONFIRMADA",
        sub: "Acceso concedido correctamente",
        badge: "VERIFIED",
        icon: "✓",
        pulse: false,
    },
    failed: {
        label: "NO RECONOCIDO",
        sub: "No se encontró coincidencia facial",
        badge: "DENIED",
        icon: "✕",
        pulse: false,
    },
};

const safeGet = (k: string) => {
    if (typeof window === "undefined") return null;

    try {
        return localStorage.getItem(k);
    } catch {
        return null;
    }
};

function euclideanDistance(a: number[], b: number[]) {
    return Math.sqrt(a.reduce((s, v, i) => s + (v - b[i]) ** 2, 0));
}

// ── Aurora Background ─────────────────────────────────────────────────────────
function MatrixRain({ active, theme }: { active: boolean; theme: Theme }) {
    const isDark = theme === "dark";

    return (
        <div
            style={{
                position: "fixed",
                inset: 0,
                zIndex: 0,
                overflow: "hidden",
                pointerEvents: "none",
                background: isDark
                    ? "radial-gradient(circle at top, #111827 0%, #050816 42%, #020617 100%)"
                    : "linear-gradient(180deg, #F8FAFC 0%, #EDE9FE 45%, #DBEAFE 100%)",
                transition: "background 0.4s ease",
            }}
        >
            <div
                style={{
                    position: "absolute",
                    width: 420,
                    height: 420,
                    top: "-120px",
                    left: "-130px",
                    borderRadius: "50%",
                    background: isDark
                        ? "rgba(139,92,246,0.34)"
                        : "rgba(139,92,246,0.22)",
                    filter: "blur(70px)",
                    opacity: active ? 0.95 : 0.72,
                    animation: "orbFloatA 9s ease-in-out infinite",
                }}
            />

            <div
                style={{
                    position: "absolute",
                    width: 460,
                    height: 460,
                    right: "-160px",
                    top: "18%",
                    borderRadius: "50%",
                    background: isDark
                        ? "rgba(56,189,248,0.28)"
                        : "rgba(56,189,248,0.20)",
                    filter: "blur(80px)",
                    opacity: active ? 1 : 0.7,
                    animation: "orbFloatB 11s ease-in-out infinite",
                }}
            />

            <div
                style={{
                    position: "absolute",
                    width: 360,
                    height: 360,
                    left: "18%",
                    bottom: "-140px",
                    borderRadius: "50%",
                    background: isDark
                        ? "rgba(236,72,153,0.18)"
                        : "rgba(236,72,153,0.14)",
                    filter: "blur(85px)",
                    opacity: active ? 0.9 : 0.55,
                    animation: "orbFloatC 12s ease-in-out infinite",
                }}
            />

            <div
                style={{
                    position: "absolute",
                    inset: 0,
                    opacity: isDark ? 0.22 : 0.16,
                    backgroundImage:
                        "linear-gradient(rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.08) 1px, transparent 1px)",
                    backgroundSize: "46px 46px",
                    maskImage: "radial-gradient(circle at center, black, transparent 75%)",
                }}
            />

            <div
                style={{
                    position: "absolute",
                    inset: 0,
                    background: isDark
                        ? "radial-gradient(circle at center, transparent 0%, rgba(2,6,23,0.72) 76%)"
                        : "radial-gradient(circle at center, transparent 0%, rgba(248,250,252,0.58) 78%)",
                }}
            />
        </div>
    );
}

// ── DotGrid ───────────────────────────────────────────────────────────────────
function DotGrid({
    scanning,
    faceDetected,
}: {
    scanning: boolean;
    faceDetected: boolean;
    theme: Theme;
}) {
    const cols = 18;
    const rows = 14;

    return (
        <div
            style={{
                position: "absolute",
                inset: 0,
                display: "grid",
                gridTemplateColumns: `repeat(${cols},1fr)`,
                gridTemplateRows: `repeat(${rows},1fr)`,
                padding: 12,
                pointerEvents: "none",
            }}
        >
            {Array.from({ length: cols * rows }).map((_, i) => {
                const cx = (i % cols) / (cols - 1);
                const cy = Math.floor(i / cols) / (rows - 1);
                const dist = Math.sqrt((cx - 0.5) ** 2 + (cy - 0.5) ** 2);
                const inFace = dist < 0.32;
                const near = dist < 0.42;
                const rnd = Math.sin(i * 137.508) * 0.5 + 0.5;

                let opacity = 0.12;
                let color = "rgba(167,139,250,0.20)";
                let size = 2;

                if (scanning && near) {
                    opacity = 0.4 + rnd * 0.6;
                    color = M.green;
                    size = inFace ? 3 : 2;
                }

                if (faceDetected && inFace) {
                    opacity = 0.75 + rnd * 0.25;
                    color = M.greenBright;
                    size = 3;
                }

                return (
                    <div
                        key={i}
                        style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                        }}
                    >
                        <div
                            style={{
                                width: size,
                                height: size,
                                borderRadius: "50%",
                                background: color,
                                opacity,
                                transition: `opacity 0.3s ${rnd * 1.1}s`,
                                animation:
                                    scanning && inFace
                                        ? `dotPulse 1.1s ease-in-out ${rnd * 1.4}s infinite`
                                        : "none",
                            }}
                        />
                    </div>
                );
            })}
        </div>
    );
}

// ── HUDCorners ────────────────────────────────────────────────────────────────
function HUDCorners({ status }: { status: StatusKey }) {
    const color = neonColor(status);

    return (
        <>
            {[
                {
                    top: 0,
                    left: 0,
                    borderTop: `2px solid ${color}`,
                    borderLeft: `2px solid ${color}`,
                },
                {
                    top: 0,
                    right: 0,
                    borderTop: `2px solid ${color}`,
                    borderRight: `2px solid ${color}`,
                },
                {
                    bottom: 0,
                    left: 0,
                    borderBottom: `2px solid ${color}`,
                    borderLeft: `2px solid ${color}`,
                },
                {
                    bottom: 0,
                    right: 0,
                    borderBottom: `2px solid ${color}`,
                    borderRight: `2px solid ${color}`,
                },
            ].map((s, i) => (
                <div
                    key={i}
                    style={{
                        position: "absolute",
                        width: 32,
                        height: 32,
                        ...s,
                        filter: `drop-shadow(0 0 7px ${color})`,
                        transition: "border-color 0.4s ease",
                    }}
                />
            ))}
        </>
    );
}

// ── FaceFrame ─────────────────────────────────────────────────────────────────
function FaceFrame({ status }: { status: StatusKey }) {
    if (!["scanning", "face_detected", "verified", "failed"].includes(status)) {
        return null;
    }

    const color =
        status === "failed"
            ? M.errorLight
            : status === "face_detected"
                ? M.greenBright
                : M.green;

    return (
        <div
            style={{
                position: "absolute",
                top: "50%",
                left: "50%",
                transform: "translate(-50%,-54%)",
                width: 162,
                height: 202,
                border: `2px solid ${color}`,
                borderRadius: "50%",
                filter: `drop-shadow(0 0 12px ${color})`,
                animation:
                    status === "scanning"
                        ? "framePulse 2s ease-in-out infinite"
                        : "none",
                transition: "border-color 0.5s",
                pointerEvents: "none",
            }}
        >
            {status === "scanning" && (
                <div
                    style={{
                        position: "absolute",
                        left: 4,
                        right: 4,
                        height: 2,
                        background: `linear-gradient(90deg,transparent,${color},transparent)`,
                        animation: "scanLine 1.7s ease-in-out infinite",
                    }}
                />
            )}
        </div>
    );
}

// ── ProgressBar ───────────────────────────────────────────────────────────────
function ProgressBar({
    value,
    color,
    bgColor,
}: {
    value: number;
    color: string;
    bgColor?: string;
}) {
    return (
        <div
            style={{
                height: 4,
                background: bgColor || "rgba(0,0,0,0.12)",
                borderRadius: 999,
                overflow: "hidden",
            }}
        >
            <div
                style={{
                    height: "100%",
                    width: `${value}%`,
                    borderRadius: 999,
                    background: `linear-gradient(90deg,${color}88,${color})`,
                    boxShadow: `0 0 12px ${color}`,
                    transition: "width 1.2s cubic-bezier(0.4,0,0.2,1)",
                }}
            />
        </div>
    );
}

// ── AttemptHistory ────────────────────────────────────────────────────────────
function AttemptHistory({
    attempts,
    theme,
}: {
    attempts: Attempt[];
    theme: Theme;
}) {
    const c = theme === "dark" ? M.dark : M.light;

    if (!attempts.length) return null;

    const sc = theme === "dark" ? M.greenBright : M.greenDark;
    const fc = theme === "dark" ? M.errorLight : M.error;

    return (
        <div style={{ marginTop: 12 }}>
            <div
                style={{
                    fontSize: 10,
                    letterSpacing: 2,
                    color: c.muted,
                    marginBottom: 6,
                }}
            >
                HISTORIAL
            </div>

            <div
                style={{
                    display: "flex",
                    gap: 6,
                    flexWrap: "wrap",
                }}
            >
                {attempts.map((a, i) => (
                    <div
                        key={i}
                        title={`${a.success ? "Correcto" : "Fallido"} · ${a.conf}%`}
                        style={{
                            width: 30,
                            height: 30,
                            borderRadius: 9,
                            border: `1px solid ${a.success ? sc : fc}`,
                            background: a.success
                                ? theme === "dark"
                                    ? "rgba(56,189,248,0.12)"
                                    : "rgba(109,40,217,0.10)"
                                : theme === "dark"
                                    ? "rgba(251,113,133,0.12)"
                                    : "rgba(239,68,68,0.08)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontSize: 12,
                            color: a.success ? sc : fc,
                            fontFamily: "monospace",
                        }}
                    >
                        {a.success ? "✓" : "✕"}
                    </div>
                ))}
            </div>
        </div>
    );
}

// ── ModelLoadingOverlay ───────────────────────────────────────────────────────
function ModelLoadingOverlay() {
    const [progress, setProgress] = useState(0);
    const [step, setStep] = useState(0);

    const steps = ["tiny_face_detector", "face_landmark_68", "face_recognition"];

    useEffect(() => {
        const i1 = setInterval(() => {
            setProgress((p) => {
                if (p >= 100) {
                    clearInterval(i1);
                    return 100;
                }

                return p + 2;
            });
        }, 40);

        const i2 = setInterval(() => {
            setStep((s) => Math.min(s + 1, steps.length - 1));
        }, 700);

        return () => {
            clearInterval(i1);
            clearInterval(i2);
        };
    }, []);

    return (
        <div
            style={{
                position: "absolute",
                inset: 0,
                zIndex: 10,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                background: "rgba(2,6,23,0.88)",
                backdropFilter: "blur(14px)",
                gap: 16,
            }}
        >
            <div
                style={{
                    position: "relative",
                    width: 90,
                    height: 90,
                }}
            >
                {[0, 10, 20].map((ins, i) => (
                    <div
                        key={i}
                        style={{
                            position: "absolute",
                            inset: ins,
                            border: `${i === 2 ? 2 : 1}px solid ${i === 2 ? M.greenBright : M.greenBorder}`,
                            borderRadius: "50%",
                            ...(i === 2
                                ? {
                                    borderTopColor: "transparent",
                                    animation: "spin 0.9s linear infinite",
                                }
                                : {}),
                        }}
                    />
                ))}

                <div
                    style={{
                        position: "absolute",
                        inset: 0,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 24,
                        color: M.greenBright,
                        textShadow: `0 0 18px ${M.greenBright}`,
                    }}
                >
                    ✦
                </div>
            </div>

            <div style={{ textAlign: "center" }}>
                <div
                    style={{
                        fontSize: 11,
                        letterSpacing: 3,
                        color: "#F8FAFC",
                        marginBottom: 5,
                    }}
                >
                    PREPARANDO RECONOCIMIENTO FACIAL
                </div>

                <div
                    style={{
                        fontSize: 10,
                        color: M.greenDim,
                        fontFamily: "monospace",
                    }}
                >
                    {steps[step]}...
                </div>
            </div>

            <div style={{ width: 210 }}>
                <ProgressBar
                    value={progress}
                    color={M.greenBright}
                    bgColor="rgba(255,255,255,0.12)"
                />

                <div
                    style={{
                        textAlign: "right",
                        fontSize: 10,
                        color: M.greenBright,
                        marginTop: 5,
                        fontFamily: "monospace",
                    }}
                >
                    {progress}%
                </div>
            </div>
        </div>
    );
}

// ── StatusBadge ───────────────────────────────────────────────────────────────
function StatusBadge({
    status,
    theme,
}: {
    status: StatusKey;
    theme: Theme;
}) {
    const meta = STATUS_META[status];
    const neon = neonColor(status);

    const pillBg =
        theme === "dark"
            ? "rgba(15,23,42,0.55)"
            : "rgba(255,255,255,0.70)";

    const pillBorder = theme === "dark" ? `${neon}55` : "rgba(15,23,42,0.10)";

    return (
        <div
            style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 7,
                padding: "7px 11px",
                background: pillBg,
                border: `1px solid ${pillBorder}`,
                borderRadius: 999,
                fontSize: 10,
                letterSpacing: 1.5,
                color: theme === "dark" ? "#F8FAFC" : "#0F172A",
                fontFamily: "monospace",
                boxShadow:
                    theme === "dark"
                        ? "0 10px 30px rgba(0,0,0,0.24), inset 0 1px 0 rgba(255,255,255,0.08)"
                        : "0 10px 28px rgba(15,23,42,0.08)",
                backdropFilter: "blur(14px)",
            }}
        >
            <div
                style={{
                    width: 7,
                    height: 7,
                    borderRadius: "50%",
                    background: neon,
                    boxShadow: `0 0 10px ${neon}`,
                    animation: meta.pulse ? "blink 1s ease-in-out infinite" : "none",
                }}
            />

            {meta.badge}
        </div>
    );
}

// ── ResultScreen ──────────────────────────────────────────────────────────────
function ResultScreen({
    status,
    confidence,
    photo,
    attempts,
    onRetry,
    onReset,
    theme,
}: {
    status: StatusKey;
    confidence: number;
    photo: string | null;
    attempts: Attempt[];
    onRetry: () => void;
    onReset: () => void;
    theme: Theme;
}) {
    const c = theme === "dark" ? M.dark : M.light;
    const success = status === "verified";

    const accent = success ? accentColor(status, theme) : theme === "dark" ? M.errorLight : M.error;
    const accentNeon = success ? M.greenBright : M.errorLight;

    const [animIn, setAnimIn] = useState(false);

    useEffect(() => {
        const t = setTimeout(() => setAnimIn(true), 60);
        return () => clearTimeout(t);
    }, []);

    const iconBg =
        theme === "dark"
            ? success
                ? "rgba(56,189,248,0.12)"
                : "rgba(251,113,133,0.12)"
            : "#ffffff";

    return (
        <div
            style={{
                position: "relative",
                zIndex: 1,
                minHeight: "100vh",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                padding: 24,
                fontFamily:
                    "'Inter', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
            }}
        >
            <div
                style={{
                    width: 154,
                    height: 154,
                    borderRadius: "50%",
                    border: `2px solid ${theme === "dark" ? accent : accentNeon}`,
                    background: iconBg,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    overflow: "hidden",
                    boxShadow: `0 0 50px ${theme === "dark" ? accent : accentNeon}55`,
                    marginBottom: photo ? 8 : 32,
                    transform: animIn ? "scale(1)" : "scale(0.5)",
                    opacity: animIn ? 1 : 0,
                    transition:
                        "transform 0.6s cubic-bezier(0.175,0.885,0.32,1.275), opacity 0.4s ease",
                }}
            >
                {photo ? (
                    <img
                        src={photo}
                        alt="Foto registrada"
                        style={{
                            width: "100%",
                            height: "100%",
                            objectFit: "cover",
                        }}
                    />
                ) : (
                    <div
                        style={{
                            fontSize: 64,
                            color: theme === "dark" ? accent : accentNeon,
                            textShadow: `0 0 20px ${theme === "dark" ? accent : accentNeon}`,
                        }}
                    >
                        {success ? "✓" : "✕"}
                    </div>
                )}
            </div>

            {photo && (
                <div
                    style={{
                        marginBottom: 24,
                        width: 38,
                        height: 38,
                        borderRadius: "50%",
                        background: success
                            ? "linear-gradient(135deg, #8B5CF6, #38BDF8)"
                            : M.errorLight,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 18,
                        color: "#ffffff",
                        fontWeight: 800,
                        boxShadow: `0 0 16px ${accent}`,
                    }}
                >
                    {success ? "✓" : "✕"}
                </div>
            )}

            <div
                style={{
                    textAlign: "center",
                    marginBottom: 28,
                    transform: animIn ? "translateY(0)" : "translateY(22px)",
                    opacity: animIn ? 1 : 0,
                    transition: "transform 0.5s ease 0.2s, opacity 0.5s ease 0.2s",
                }}
            >
                <div
                    style={{
                        display: "inline-block",
                        fontSize: 11,
                        letterSpacing: 4,
                        color: success ? M.greenBright : M.errorLight,
                        marginBottom: 12,
                        padding: "5px 13px",
                        background:
                            theme === "dark"
                                ? "rgba(15,23,42,0.72)"
                                : "rgba(255,255,255,0.76)",
                        border: `1px solid ${success ? M.greenBorder : "rgba(251,113,133,0.4)"}`,
                        borderRadius: 999,
                        textShadow:
                            theme === "dark"
                                ? `0 0 12px ${success ? M.greenBright : M.errorLight}`
                                : "none",
                        backdropFilter: "blur(12px)",
                    }}
                >
                    {success ? "ACCESO CONCEDIDO" : "ACCESO DENEGADO"}
                </div>

                <div
                    style={{
                        fontSize: 29,
                        fontWeight: 900,
                        color: c.text,
                        marginBottom: 12,
                        letterSpacing: -0.5,
                    }}
                >
                    {success ? "Identidad verificada" : "No reconocido"}
                </div>

                <div
                    style={{
                        fontSize: 14,
                        color: c.muted,
                        maxWidth: 350,
                        lineHeight: 1.7,
                    }}
                >
                    {success
                        ? "Tu identidad biométrica ha sido confirmada correctamente."
                        : "No encontramos coincidencia. Regístrate primero o vuelve a intentarlo."}
                </div>
            </div>

            <div
                style={{
                    width: "100%",
                    maxWidth: 360,
                    background:
                        theme === "dark"
                            ? "linear-gradient(145deg, rgba(15,23,42,0.76), rgba(30,41,59,0.44))"
                            : "rgba(255,255,255,0.76)",
                    border: `1px solid ${theme === "dark" ? `${accent}44` : c.border}`,
                    borderRadius: 22,
                    padding: "18px 20px",
                    marginBottom: 24,
                    backdropFilter: "blur(18px)",
                    boxShadow:
                        theme === "dark"
                            ? "0 22px 60px rgba(0,0,0,0.34), inset 0 1px 0 rgba(255,255,255,0.07)"
                            : "0 18px 50px rgba(15,23,42,0.12)",
                    transform: animIn ? "translateY(0)" : "translateY(22px)",
                    opacity: animIn ? 1 : 0,
                    transition: "transform 0.5s ease 0.35s, opacity 0.5s ease 0.35s",
                }}
            >
                <div
                    style={{
                        fontSize: 10,
                        letterSpacing: 2,
                        color: c.muted,
                        marginBottom: 10,
                    }}
                >
                    CONFIANZA BIOMÉTRICA
                </div>

                <div
                    style={{
                        display: "flex",
                        justifyContent: "space-between",
                        marginBottom: 9,
                    }}
                >
                    <span
                        style={{
                            fontSize: 13,
                            color: c.text,
                            fontWeight: 600,
                        }}
                    >
                        Coincidencia facial
                    </span>

                    <span
                        style={{
                            fontSize: 13,
                            fontFamily: "monospace",
                            color: success ? M.greenBright : M.errorLight,
                            background:
                                theme === "dark"
                                    ? "rgba(255,255,255,0.06)"
                                    : "rgba(15,23,42,0.06)",
                            padding: "2px 8px",
                            borderRadius: 999,
                        }}
                    >
                        {confidence}%
                    </span>
                </div>

                <ProgressBar
                    value={confidence}
                    color={accent}
                    bgColor={
                        theme === "dark"
                            ? "rgba(255,255,255,0.10)"
                            : "rgba(15,23,42,0.10)"
                    }
                />

                <AttemptHistory attempts={attempts} theme={theme} />
            </div>

            <div
                style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: 10,
                    width: "100%",
                    maxWidth: 360,
                    transform: animIn ? "translateY(0)" : "translateY(22px)",
                    opacity: animIn ? 1 : 0,
                    transition: "transform 0.5s ease 0.5s, opacity 0.5s ease 0.5s",
                }}
            >
                <button
                    onClick={onRetry}
                    style={{
                        padding: "15px 24px",
                        background: "linear-gradient(135deg, #8B5CF6 0%, #38BDF8 100%)",
                        border: "1px solid rgba(255,255,255,0.22)",
                        borderRadius: 16,
                        color: "#ffffff",
                        fontSize: 12,
                        letterSpacing: 1.8,
                        cursor: "pointer",
                        fontFamily: "inherit",
                        fontWeight: 800,
                        boxShadow:
                            "0 16px 36px rgba(56,189,248,0.22), 0 8px 28px rgba(139,92,246,0.24)",
                    }}
                >
                    REINTENTAR IDENTIFICACIÓN
                </button>

                <button
                    onClick={onReset}
                    style={{
                        padding: "13px 24px",
                        background:
                            theme === "dark"
                                ? "rgba(15,23,42,0.45)"
                                : "rgba(255,255,255,0.68)",
                        border: `1px solid ${theme === "dark" ? M.greenBorder : c.border}`,
                        borderRadius: 16,
                        color: theme === "dark" ? M.greenDim : c.muted,
                        fontSize: 11,
                        letterSpacing: 1.8,
                        cursor: "pointer",
                        fontFamily: "inherit",
                        fontWeight: 700,
                        backdropFilter: "blur(12px)",
                    }}
                >
                    CAMBIAR USUARIO
                </button>
            </div>
        </div>
    );
}

// ── MAIN ─────────────────────────────────────────────────────────────────────
export default function NexusID() {
    const [theme, setTheme] = useState<Theme>("dark");
    const [status, setStatus] = useState<StatusKey>("idle");
    const [view, setView] = useState<"identify" | "result">("identify");
    const [confidence, setConfidence] = useState(0);
    const [attempts, setAttempts] = useState<Attempt[]>([]);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [registeredPhoto, setRegisteredPhoto] = useState<string | null>(() =>
        safeGet("face_photo_demo")
    );
    const [modelsLoaded, setModelsLoaded] = useState(false);
    const [cameraActive, setCameraActive] = useState(false);
    const [hasRegistered, setHasRegistered] = useState(false);
    const [mode, setMode] = useState<Mode>("login");
    const [matrixActive, setMatrixActive] = useState(false);

    const videoRef = useRef<HTMLVideoElement | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const streamRef = useRef<MediaStream | null>(null);

    const c = theme === "dark" ? M.dark : M.light;
    const isScanning = status === "scanning";
    const isFaceDetected = status === "face_detected";
    const isResult = status === "verified" || status === "failed";
    const bodyAccent = accentColor(status, theme);
    const meta = STATUS_META[status];

    useEffect(() => {
        setHasRegistered(!!localStorage.getItem("face_descriptor_demo"));
    }, []);

    useEffect(() => {
        return () => stopCamera();
    }, []);

    async function loadModels() {
        try {
            setStatus("loading_models");
            setErrorMsg(null);

            await faceapi.nets.tinyFaceDetector.loadFromUri("/models");
            await faceapi.nets.faceLandmark68Net.loadFromUri("/models");
            await faceapi.nets.faceRecognitionNet.loadFromUri("/models");

            setModelsLoaded(true);
            return true;
        } catch {
            setErrorMsg("No se pudieron cargar los modelos. Verifica /public/models.");
            setStatus("idle");
            return false;
        }
    }

    async function startCamera() {
        if (!modelsLoaded) {
            const ok = await loadModels();
            if (!ok) return;
        }

        try {
            setStatus("camera_permission");
            setErrorMsg(null);

            const stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: "user" },
                audio: false,
            });

            streamRef.current = stream;

            if (!videoRef.current) return;

            videoRef.current.srcObject = stream;
            await videoRef.current.play();

            setCameraActive(true);
            setStatus("camera_active");
        } catch {
            setErrorMsg("No se pudo acceder a la cámara. Revisa los permisos del navegador.");
            setStatus("idle");
        }
    }

    function stopCamera() {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach((t) => t.stop());
            streamRef.current = null;
        }

        setCameraActive(false);
    }

    function captureFrame() {
        const video = videoRef.current;
        const canvas = canvasRef.current;

        if (!video || !canvas) return false;

        if (!video.videoWidth || !video.videoHeight) {
            setErrorMsg("La cámara aún no está lista.");
            return false;
        }

        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;

        const ctx = canvas.getContext("2d");

        if (!ctx) return false;

        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

        return true;
    }

    async function handleRegister() {
        if (status !== "camera_active") return;

        setStatus("scanning");
        setMatrixActive(true);
        setErrorMsg(null);

        await new Promise((r) => setTimeout(r, 400));

        if (!captureFrame()) {
            setStatus("camera_active");
            setMatrixActive(false);
            return;
        }

        setStatus("face_detected");

        const canvas = canvasRef.current!;

        const detection = await faceapi
            .detectSingleFace(canvas, new faceapi.TinyFaceDetectorOptions())
            .withFaceLandmarks()
            .withFaceDescriptor();

        if (!detection) {
            setErrorMsg("No se detectó ninguna cara. Intenta con más luz.");
            setStatus("camera_active");
            setMatrixActive(false);
            return;
        }

        localStorage.setItem(
            "face_descriptor_demo",
            JSON.stringify(Array.from(detection.descriptor))
        );

        const { x, y, width, height } = detection.detection.box;
        const size = Math.max(width, height) * 1.4;
        const cx = x + width / 2;
        const cy = y + height / 2;

        const photoCanvas = document.createElement("canvas");
        photoCanvas.width = 200;
        photoCanvas.height = 200;

        const pCtx = photoCanvas.getContext("2d")!;

        pCtx.drawImage(
            canvas,
            cx - size / 2,
            cy - size / 2,
            size,
            size,
            0,
            0,
            200,
            200
        );

        const photoUrl = photoCanvas.toDataURL("image/jpeg", 0.85);

        localStorage.setItem("face_photo_demo", photoUrl);

        setRegisteredPhoto(photoUrl);
        setHasRegistered(true);
        setStatus("camera_active");
        setMatrixActive(false);
        setErrorMsg(null);

        alert("Registro exitoso. Tu cara ha sido guardada. Ahora puedes identificarte.");
    }

    async function handleIdentify() {
        if (status !== "camera_active") return;

        const stored = localStorage.getItem("face_descriptor_demo");

        if (!stored) {
            setErrorMsg("No hay cara registrada. Regístrate primero.");
            return;
        }

        setStatus("scanning");
        setMatrixActive(true);
        setErrorMsg(null);

        await new Promise((r) => setTimeout(r, 400));

        if (!captureFrame()) {
            setStatus("camera_active");
            setMatrixActive(false);
            return;
        }

        setStatus("face_detected");

        await new Promise((r) => setTimeout(r, 800));

        const canvas = canvasRef.current!;

        const detection = await faceapi
            .detectSingleFace(canvas, new faceapi.TinyFaceDetectorOptions())
            .withFaceLandmarks()
            .withFaceDescriptor();

        if (!detection) {
            setErrorMsg("No se detectó ninguna cara.");
            setStatus("camera_active");
            setMatrixActive(false);
            return;
        }

        const dist = euclideanDistance(
            JSON.parse(stored) as number[],
            Array.from(detection.descriptor)
        );

        const THRESHOLD = 0.55;
        const success = dist < THRESHOLD;

        const conf = Math.min(
            success
                ? Math.round((1 - dist / THRESHOLD) * 100)
                : Math.round(dist * 30),
            99
        );

        setConfidence(conf);
        setAttempts((p) => [...p, { success, conf }]);
        setStatus(success ? "verified" : "failed");
        setMatrixActive(false);

        setTimeout(() => {
            stopCamera();
            setView("result");
        }, 900);
    }

    function handleRetry() {
        setView("identify");
        setStatus("camera_active");
        setCameraActive(false);
        setMatrixActive(false);
    }

    function handleReset() {
        setView("identify");
        setStatus("idle");
        stopCamera();
        setConfidence(0);
        setAttempts([]);
        setMatrixActive(false);
    }

    return (
        <div
            style={{
                minHeight: "100vh",
                background: theme === "dark" ? M.dark.bg : M.light.bg,
                fontFamily:
                    "'Inter', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
                position: "relative",
                overflow: "hidden",
                transition: "background 0.4s ease",
                color: c.text,
            }}
        >
            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=Orbitron:wght@700;900&display=swap');

                * {
                    box-sizing: border-box;
                }

                ::selection {
                    background: rgba(139,92,246,0.35);
                    color: #ffffff;
                }

                ::-webkit-scrollbar {
                    width: 5px;
                }

                ::-webkit-scrollbar-thumb {
                    background: rgba(167,139,250,0.35);
                    border-radius: 999px;
                }

                @keyframes spin {
                    to {
                        transform: rotate(360deg);
                    }
                }

                @keyframes blink {
                    0%, 100% {
                        opacity: 1;
                    }
                    50% {
                        opacity: 0.24;
                    }
                }

                @keyframes scanLine {
                    0% {
                        top: 8px;
                        opacity: 0;
                    }
                    8% {
                        opacity: 1;
                    }
                    92% {
                        opacity: 1;
                    }
                    100% {
                        top: calc(100% - 8px);
                        opacity: 0;
                    }
                }

                @keyframes framePulse {
                    0%, 100% {
                        box-shadow: 0 0 12px rgba(139,92,246,0.75);
                    }
                    50% {
                        box-shadow:
                            0 0 26px rgba(56,189,248,0.75),
                            0 0 54px rgba(139,92,246,0.35);
                    }
                }

                @keyframes dotPulse {
                    0%, 100% {
                        transform: scale(1);
                        opacity: .55;
                    }
                    50% {
                        transform: scale(1.9);
                        opacity: 1;
                    }
                }

                @keyframes floatIn {
                    from {
                        transform: translateY(16px);
                        opacity: 0;
                    }
                    to {
                        transform: translateY(0);
                        opacity: 1;
                    }
                }

                @keyframes glitch {
                    0%, 96%, 100% {
                        transform: none;
                        filter: none;
                    }
                    97% {
                        transform: translateX(-1px);
                        filter: drop-shadow(2px 0 #38BDF8);
                    }
                    98% {
                        transform: translateX(1px);
                        filter: drop-shadow(-2px 0 #EC4899);
                    }
                }

                @keyframes orbFloatA {
                    0%, 100% {
                        transform: translate(0, 0) scale(1);
                    }
                    50% {
                        transform: translate(70px, 55px) scale(1.08);
                    }
                }

                @keyframes orbFloatB {
                    0%, 100% {
                        transform: translate(0, 0) scale(1);
                    }
                    50% {
                        transform: translate(-75px, 45px) scale(1.12);
                    }
                }

                @keyframes orbFloatC {
                    0%, 100% {
                        transform: translate(0, 0) scale(1);
                    }
                    50% {
                        transform: translate(45px, -65px) scale(1.08);
                    }
                }

                button {
                    transition:
                        background 0.2s ease,
                        border-color 0.2s ease,
                        color 0.2s ease,
                        transform 0.2s ease,
                        box-shadow 0.2s ease;
                }

                button:hover {
                    transform: translateY(-1px);
                }

                button:active {
                    transform: translateY(0) scale(0.99);
                }

                button:focus-visible {
                    outline: 2px solid rgba(56,189,248,0.8);
                    outline-offset: 3px;
                }

                video {
                    width: 100%;
                    height: 100%;
                    object-fit: cover;
                    display: block;
                }
            `}</style>

            <MatrixRain active={matrixActive} theme={theme} />

            <canvas ref={canvasRef} style={{ display: "none" }} />

            <div
                style={{
                    position: "fixed",
                    inset: 0,
                    zIndex: 0,
                    pointerEvents: "none",
                    background:
                        theme === "dark"
                            ? "radial-gradient(ellipse at 50% 35%, rgba(139,92,246,0.08) 0%, transparent 58%)"
                            : "radial-gradient(ellipse at 50% 35%, rgba(139,92,246,0.06) 0%, transparent 58%)",
                }}
            />

            {view === "result" ? (
                <ResultScreen
                    status={status}
                    confidence={confidence}
                    photo={registeredPhoto}
                    attempts={attempts}
                    onRetry={handleRetry}
                    onReset={handleReset}
                    theme={theme}
                />
            ) : (
                <div
                    style={{
                        position: "relative",
                        zIndex: 1,
                        maxWidth: 520,
                        margin: "0 auto",
                        padding: "24px 16px",
                        display: "flex",
                        flexDirection: "column",
                        minHeight: "100vh",
                    }}
                >
                    <div
                        style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            marginBottom: 26,
                            animation: "floatIn 0.5s ease both",
                            gap: 12,
                        }}
                    >
                        <div>
                            <div
                                style={{
                                    display: "inline-block",
                                    fontSize: 24,
                                    fontWeight: 900,
                                    fontFamily: "'Orbitron', sans-serif",
                                    color: theme === "dark" ? "#F8FAFC" : "#0F172A",
                                    letterSpacing: 3,
                                    textShadow:
                                        theme === "dark"
                                            ? "0 0 24px rgba(139,92,246,0.65), 0 0 42px rgba(56,189,248,0.35)"
                                            : "none",
                                    animation: "glitch 10s ease-in-out infinite",
                                    ...(theme === "light"
                                        ? {
                                            background: "rgba(255,255,255,0.68)",
                                            padding: "5px 14px",
                                            borderRadius: 999,
                                            border: "1px solid rgba(15,23,42,0.10)",
                                            backdropFilter: "blur(14px)",
                                        }
                                        : {}),
                                }}
                            >
                                NOVA ID
                            </div>

                            <div
                                style={{
                                    fontSize: 9,
                                    letterSpacing: 2.4,
                                    marginTop: 7,
                                    color: theme === "dark" ? M.greenDim : c.muted,
                                    fontWeight: 700,
                                }}
                            >
                                ACCESO BIOMÉTRICO INTELIGENTE
                            </div>
                        </div>

                        <div
                            style={{
                                display: "flex",
                                alignItems: "center",
                                gap: 10,
                            }}
                        >
                            <StatusBadge status={status} theme={theme} />

                            <button
                                onClick={() =>
                                    setTheme((t) => (t === "dark" ? "light" : "dark"))
                                }
                                title="Cambiar tema"
                                style={{
                                    width: 38,
                                    height: 38,
                                    borderRadius: 999,
                                    background:
                                        theme === "dark"
                                            ? "rgba(15,23,42,0.56)"
                                            : "rgba(255,255,255,0.72)",
                                    border: `1px solid ${theme === "dark" ? M.greenBorder : c.border}`,
                                    color: theme === "dark" ? "#F8FAFC" : "#0F172A",
                                    fontSize: 15,
                                    cursor: "pointer",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    backdropFilter: "blur(14px)",
                                    boxShadow:
                                        theme === "dark"
                                            ? "0 12px 30px rgba(0,0,0,0.25)"
                                            : "0 12px 28px rgba(15,23,42,0.09)",
                                }}
                            >
                                {theme === "dark" ? "☀" : "☾"}
                            </button>
                        </div>
                    </div>

                    <div
                        style={{
                            position: "relative",
                            background:
                                theme === "dark"
                                    ? "linear-gradient(145deg, rgba(15,23,42,0.78), rgba(30,41,59,0.46))"
                                    : "rgba(255,255,255,0.72)",
                            border: `1px solid ${theme === "dark"
                                ? "rgba(167,139,250,0.28)"
                                : "rgba(15,23,42,0.10)"
                                }`,
                            borderRadius: 28,
                            overflow: "hidden",
                            marginBottom: 16,
                            aspectRatio: "4/3",
                            backdropFilter: "blur(22px)",
                            boxShadow:
                                theme === "dark"
                                    ? "0 28px 80px rgba(0,0,0,0.45), 0 0 50px rgba(139,92,246,0.16), inset 0 1px 0 rgba(255,255,255,0.08)"
                                    : "0 24px 70px rgba(15,23,42,0.16), inset 0 1px 0 rgba(255,255,255,0.8)",
                            animation: "floatIn 0.5s ease 0.1s both",
                        }}
                    >
                        <video
                            ref={videoRef}
                            playsInline
                            muted
                            style={{
                                position: "absolute",
                                inset: 0,
                                width: "100%",
                                height: "100%",
                                objectFit: "cover",
                                display: cameraActive ? "block" : "none",
                            }}
                        />

                        {!cameraActive && (
                            <div
                                style={{
                                    position: "absolute",
                                    inset: 0,
                                    background:
                                        theme === "dark"
                                            ? "radial-gradient(circle at center, rgba(139,92,246,0.22) 0%, rgba(15,23,42,0.92) 55%, rgba(2,6,23,1) 100%)"
                                            : "radial-gradient(circle at center, rgba(219,234,254,0.9) 0%, rgba(255,255,255,0.95) 100%)",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                }}
                            >
                                {status === "camera_permission" ? (
                                    <div
                                        style={{
                                            textAlign: "center",
                                            padding: 24,
                                        }}
                                    >
                                        <div
                                            style={{
                                                fontSize: 38,
                                                marginBottom: 13,
                                                color: M.greenBright,
                                                textShadow: `0 0 18px ${M.greenBright}`,
                                            }}
                                        >
                                            ◈
                                        </div>

                                        <div
                                            style={{
                                                fontSize: 13,
                                                letterSpacing: 1,
                                                color: c.text,
                                                fontWeight: 800,
                                                marginBottom: 8,
                                            }}
                                        >
                                            Permiso requerido
                                        </div>

                                        <div
                                            style={{
                                                fontSize: 12,
                                                color: c.muted,
                                                lineHeight: 1.6,
                                            }}
                                        >
                                            Tu navegador solicitará acceso a la cámara.
                                        </div>
                                    </div>
                                ) : status === "loading_models" ? null : (
                                    <div style={{ textAlign: "center" }}>
                                        <div
                                            style={{
                                                width: 82,
                                                height: 82,
                                                margin: "0 auto 13px",
                                                borderRadius: "50%",
                                                display: "flex",
                                                alignItems: "center",
                                                justifyContent: "center",
                                                background:
                                                    theme === "dark"
                                                        ? "rgba(255,255,255,0.06)"
                                                        : "rgba(15,23,42,0.05)",
                                                border: `1px solid ${theme === "dark"
                                                    ? "rgba(167,139,250,0.24)"
                                                    : "rgba(15,23,42,0.08)"
                                                    }`,
                                                color: M.greenDim,
                                                fontSize: 42,
                                                boxShadow:
                                                    theme === "dark"
                                                        ? "0 0 30px rgba(139,92,246,0.18)"
                                                        : "0 14px 35px rgba(15,23,42,0.08)",
                                            }}
                                        >
                                            ◎
                                        </div>

                                        <div
                                            style={{
                                                fontSize: 11,
                                                letterSpacing: 2,
                                                color: c.muted,
                                                fontWeight: 800,
                                            }}
                                        >
                                            CÁMARA INACTIVA
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {cameraActive && (
                            <DotGrid
                                scanning={isScanning}
                                faceDetected={isFaceDetected}
                                theme="dark"
                            />
                        )}

                        <FaceFrame status={status} />

                        {cameraActive && <HUDCorners status={status} />}

                        {status === "loading_models" && <ModelLoadingOverlay />}

                        {cameraActive && (
                            <>
                                <div
                                    style={{
                                        position: "absolute",
                                        top: 14,
                                        left: 14,
                                        fontSize: 9,
                                        letterSpacing: 1,
                                        color: "#E0F2FE",
                                        fontFamily: "monospace",
                                        lineHeight: 1.85,
                                        opacity: 0.72,
                                        textShadow: "0 0 8px rgba(56,189,248,0.7)",
                                    }}
                                >
                                    <div>NOVA v2.4.1</div>
                                    <div>BIOMETRIC</div>
                                    <div>LIVE</div>
                                </div>

                                <div
                                    style={{
                                        position: "absolute",
                                        top: 14,
                                        right: 14,
                                        fontSize: 9,
                                        letterSpacing: 1,
                                        color: isScanning ? M.greenBright : M.greenDim,
                                        fontFamily: "monospace",
                                        textAlign: "right",
                                        lineHeight: 1.85,
                                        opacity: 0.75,
                                    }}
                                >
                                    <div>REC ●</div>
                                    <div>NEURAL</div>
                                    <div>ACTIVE</div>
                                </div>
                            </>
                        )}

                        {isResult && cameraActive && (
                            <div
                                style={{
                                    position: "absolute",
                                    inset: 0,
                                    background:
                                        status === "verified"
                                            ? "rgba(56,189,248,0.12)"
                                            : "rgba(251,113,133,0.12)",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    fontSize: 72,
                                    color:
                                        status === "verified"
                                            ? M.greenBright
                                            : M.errorLight,
                                    textShadow: `0 0 30px ${status === "verified" ? M.greenBright : M.errorLight
                                        }`,
                                }}
                            >
                                {status === "verified" ? "✓" : "✕"}
                            </div>
                        )}
                    </div>

                    <div
                        style={{
                            background:
                                theme === "dark"
                                    ? "linear-gradient(145deg, rgba(15,23,42,0.72), rgba(30,41,59,0.38))"
                                    : "rgba(255,255,255,0.76)",
                            border: `1px solid ${theme === "dark"
                                ? status === "failed"
                                    ? "rgba(251,113,133,0.38)"
                                    : "rgba(167,139,250,0.24)"
                                : status === "failed"
                                    ? "rgba(239,68,68,0.24)"
                                    : "rgba(15,23,42,0.10)"
                                }`,
                            borderRadius: 20,
                            padding: "16px 17px",
                            marginBottom: 16,
                            backdropFilter: "blur(20px)",
                            boxShadow:
                                theme === "dark"
                                    ? "0 18px 50px rgba(0,0,0,0.28), inset 0 1px 0 rgba(255,255,255,0.06)"
                                    : "0 16px 40px rgba(15,23,42,0.10)",
                            animation: "floatIn 0.5s ease 0.2s both",
                        }}
                    >
                        <div
                            style={{
                                display: "flex",
                                alignItems: "center",
                                gap: 12,
                            }}
                        >
                            <div
                                style={{
                                    fontSize: 22,
                                    minWidth: 38,
                                    height: 38,
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    background:
                                        theme === "dark"
                                            ? "rgba(255,255,255,0.06)"
                                            : "rgba(15,23,42,0.05)",
                                    borderRadius: 13,
                                    border: `1px solid ${neonColor(status)}44`,
                                    color:
                                        theme === "dark"
                                            ? bodyAccent
                                            : neonColor(status),
                                    textShadow: `0 0 10px ${neonColor(status)}`,
                                    animation: meta.pulse
                                        ? "blink 1.3s ease-in-out infinite"
                                        : "none",
                                }}
                            >
                                {meta.icon}
                            </div>

                            <div>
                                <div
                                    style={{
                                        fontSize: 12,
                                        fontWeight: 900,
                                        letterSpacing: 1,
                                        color: bodyAccent,
                                        textShadow:
                                            theme === "dark"
                                                ? `0 0 8px ${bodyAccent}88`
                                                : "none",
                                    }}
                                >
                                    {meta.label}
                                </div>

                                <div
                                    style={{
                                        fontSize: 11,
                                        color: c.muted,
                                        marginTop: 3,
                                        lineHeight: 1.5,
                                    }}
                                >
                                    {meta.sub}
                                </div>
                            </div>
                        </div>

                        {(isScanning || isFaceDetected) && (
                            <div style={{ marginTop: 12 }}>
                                <ProgressBar
                                    value={isFaceDetected ? 76 : 44}
                                    color={
                                        isFaceDetected
                                            ? theme === "dark"
                                                ? M.greenBright
                                                : M.greenDark
                                            : theme === "dark"
                                                ? M.green
                                                : M.greenDark
                                    }
                                    bgColor={
                                        theme === "dark"
                                            ? "rgba(255,255,255,0.10)"
                                            : "rgba(15,23,42,0.08)"
                                    }
                                />
                            </div>
                        )}

                        {errorMsg && (
                            <div
                                style={{
                                    marginTop: 10,
                                    fontSize: 11,
                                    color:
                                        theme === "dark" ? M.errorLight : M.error,
                                    background:
                                        theme === "dark"
                                            ? "rgba(251,113,133,0.12)"
                                            : "rgba(239,68,68,0.08)",
                                    border: `1px solid ${theme === "dark" ? M.errorLight : M.error
                                        }44`,
                                    borderRadius: 12,
                                    padding: "8px 10px",
                                    letterSpacing: 0.2,
                                }}
                            >
                                {errorMsg}
                            </div>
                        )}

                        <AttemptHistory attempts={attempts} theme={theme} />
                    </div>

                    {cameraActive && status === "camera_active" && (
                        <div
                            style={{
                                display: "flex",
                                gap: 8,
                                marginBottom: 11,
                                animation: "floatIn 0.3s ease both",
                                background:
                                    theme === "dark"
                                        ? "rgba(15,23,42,0.42)"
                                        : "rgba(255,255,255,0.58)",
                                border: `1px solid ${theme === "dark" ? M.greenBorder : c.border
                                    }`,
                                padding: 5,
                                borderRadius: 16,
                                backdropFilter: "blur(14px)",
                            }}
                        >
                            {(["login", "register"] as Mode[]).map((m) => (
                                <button
                                    key={m}
                                    onClick={() => setMode(m)}
                                    style={{
                                        flex: 1,
                                        padding: "10px",
                                        borderRadius: 12,
                                        border: `1px solid ${mode === m
                                            ? "rgba(255,255,255,0.24)"
                                            : "transparent"
                                            }`,
                                        background:
                                            mode === m
                                                ? "linear-gradient(135deg, rgba(139,92,246,0.9), rgba(56,189,248,0.75))"
                                                : "transparent",
                                        color:
                                            mode === m
                                                ? "#ffffff"
                                                : theme === "dark"
                                                    ? M.greenDim
                                                    : c.muted,
                                        fontSize: 10,
                                        letterSpacing: 1.5,
                                        cursor: "pointer",
                                        fontFamily: "inherit",
                                        fontWeight: 900,
                                    }}
                                >
                                    {m === "login" ? "IDENTIFICAR" : "REGISTRAR"}
                                </button>
                            ))}
                        </div>
                    )}

                    {!hasRegistered && cameraActive && (
                        <div
                            style={{
                                marginBottom: 11,
                                fontSize: 11,
                                color: theme === "dark" ? M.warnDark : M.warn,
                                background:
                                    theme === "dark"
                                        ? "rgba(251,191,36,0.10)"
                                        : "rgba(245,158,11,0.08)",
                                border: `1px solid ${theme === "dark" ? M.warnDark : M.warn
                                    }55`,
                                borderRadius: 13,
                                padding: "8px 11px",
                                letterSpacing: 0.2,
                            }}
                        >
                            Sin cara registrada. Usa REGISTRAR para guardar tu cara primero.
                        </div>
                    )}

                    <div
                        style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: 10,
                            animation: "floatIn 0.5s ease 0.3s both",
                        }}
                    >
                        {!cameraActive ? (
                            <button
                                onClick={startCamera}
                                disabled={["loading_models", "camera_permission"].includes(
                                    status
                                )}
                                style={{
                                    padding: "15px",
                                    background:
                                        status === "idle"
                                            ? "linear-gradient(135deg, #8B5CF6 0%, #38BDF8 100%)"
                                            : "transparent",
                                    border: `1px solid ${status === "idle"
                                        ? "rgba(255,255,255,0.24)"
                                        : theme === "dark"
                                            ? M.greenBorder
                                            : c.border
                                        }`,
                                    borderRadius: 16,
                                    color:
                                        status === "idle"
                                            ? "#ffffff"
                                            : theme === "dark"
                                                ? M.greenDim
                                                : c.muted,
                                    fontSize: 12,
                                    letterSpacing: 1.8,
                                    cursor: status === "idle" ? "pointer" : "not-allowed",
                                    fontFamily: "inherit",
                                    fontWeight: 900,
                                    opacity: status === "idle" ? 1 : 0.55,
                                    boxShadow:
                                        status === "idle"
                                            ? "0 16px 36px rgba(56,189,248,0.22), 0 8px 28px rgba(139,92,246,0.24)"
                                            : "none",
                                }}
                            >
                                ACTIVAR VERIFICACIÓN
                            </button>
                        ) : (
                            <button
                                onClick={mode === "login" ? handleIdentify : handleRegister}
                                disabled={status !== "camera_active"}
                                style={{
                                    padding: "15px",
                                    background:
                                        status === "camera_active"
                                            ? "linear-gradient(135deg, #8B5CF6 0%, #38BDF8 100%)"
                                            : "transparent",
                                    border: `1px solid ${status === "camera_active"
                                        ? "rgba(255,255,255,0.24)"
                                        : theme === "dark"
                                            ? M.greenBorder
                                            : c.border
                                        }`,
                                    borderRadius: 16,
                                    color:
                                        status === "camera_active"
                                            ? "#ffffff"
                                            : theme === "dark"
                                                ? M.greenDim
                                                : c.muted,
                                    fontSize: 12,
                                    letterSpacing: 1.8,
                                    cursor:
                                        status === "camera_active" ? "pointer" : "not-allowed",
                                    fontFamily: "inherit",
                                    fontWeight: 900,
                                    opacity: status === "camera_active" ? 1 : 0.45,
                                    boxShadow:
                                        status === "camera_active"
                                            ? "0 16px 36px rgba(56,189,248,0.22), 0 8px 28px rgba(139,92,246,0.24)"
                                            : "none",
                                }}
                            >
                                {mode === "login"
                                    ? "INICIAR ESCANEO FACIAL"
                                    : "GUARDAR ROSTRO"}
                            </button>
                        )}

                        <button
                            onClick={handleReset}
                            style={{
                                padding: "12px",
                                background:
                                    theme === "dark"
                                        ? "rgba(15,23,42,0.42)"
                                        : "rgba(255,255,255,0.62)",
                                border: `1px solid ${theme === "dark" ? M.greenBorder : c.border
                                    }`,
                                borderRadius: 16,
                                color: theme === "dark" ? M.greenDim : c.muted,
                                fontSize: 10,
                                letterSpacing: 1.8,
                                cursor: "pointer",
                                fontFamily: "inherit",
                                fontWeight: 800,
                                backdropFilter: "blur(12px)",
                            }}
                        >
                            REINICIAR SISTEMA
                        </button>
                    </div>

                    <div
                        style={{
                            marginTop: "auto",
                            paddingTop: 22,
                            textAlign: "center",
                            fontSize: 9,
                            letterSpacing: 2,
                            color: theme === "dark" ? M.greenDim : c.subtext,
                            opacity: 0.58,
                        }}
                    >
                        NOVA ID BIOMETRIC SYSTEM © 2026 · v2.4.1
                    </div>
                </div>
            )}
        </div>
    );
}