"use client";

import dynamic from "next/dynamic";

const NexusID = dynamic(() => import("./NexusID"), {
    ssr: false,
    loading: () => (
        <div
            style={{
                minHeight: "100vh",
                position: "relative",
                overflow: "hidden",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background:
                    "radial-gradient(circle at top, #111827 0%, #050816 42%, #020617 100%)",
                fontFamily:
                    "'Inter', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
                color: "#F8FAFC",
            }}
        >
            {/* Luz morada */}
            <div
                style={{
                    position: "absolute",
                    width: 420,
                    height: 420,
                    top: "-130px",
                    left: "-120px",
                    borderRadius: "50%",
                    background: "rgba(139,92,246,0.34)",
                    filter: "blur(75px)",
                    animation: "novaOrbA 9s ease-in-out infinite",
                }}
            />

            {/* Luz azul */}
            <div
                style={{
                    position: "absolute",
                    width: 460,
                    height: 460,
                    right: "-170px",
                    top: "18%",
                    borderRadius: "50%",
                    background: "rgba(56,189,248,0.28)",
                    filter: "blur(85px)",
                    animation: "novaOrbB 11s ease-in-out infinite",
                }}
            />

            {/* Luz rosa */}
            <div
                style={{
                    position: "absolute",
                    width: 360,
                    height: 360,
                    left: "18%",
                    bottom: "-150px",
                    borderRadius: "50%",
                    background: "rgba(236,72,153,0.18)",
                    filter: "blur(90px)",
                    animation: "novaOrbC 12s ease-in-out infinite",
                }}
            />

            {/* Grid suave */}
            <div
                style={{
                    position: "absolute",
                    inset: 0,
                    opacity: 0.2,
                    backgroundImage:
                        "linear-gradient(rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.08) 1px, transparent 1px)",
                    backgroundSize: "46px 46px",
                    maskImage: "radial-gradient(circle at center, black, transparent 75%)",
                }}
            />

            {/* Viñeta */}
            <div
                style={{
                    position: "absolute",
                    inset: 0,
                    background:
                        "radial-gradient(circle at center, transparent 0%, rgba(2,6,23,0.74) 78%)",
                }}
            />

            {/* Tarjeta central */}
            <div
                style={{
                    position: "relative",
                    zIndex: 2,
                    width: "86%",
                    maxWidth: 340,
                    padding: "30px 24px",
                    borderRadius: 28,
                    textAlign: "center",
                    background:
                        "linear-gradient(145deg, rgba(15,23,42,0.74), rgba(30,41,59,0.44))",
                    border: "1px solid rgba(167,139,250,0.26)",
                    boxShadow:
                        "0 28px 80px rgba(0,0,0,0.45), 0 0 50px rgba(139,92,246,0.18), inset 0 1px 0 rgba(255,255,255,0.08)",
                    backdropFilter: "blur(24px)",
                }}
            >
                {/* Logo loader */}
                <div
                    style={{
                        position: "relative",
                        width: 104,
                        height: 104,
                        margin: "0 auto 22px",
                    }}
                >
                    <div
                        style={{
                            position: "absolute",
                            inset: 0,
                            borderRadius: "50%",
                            border: "1px solid rgba(167,139,250,0.28)",
                            boxShadow: "0 0 34px rgba(139,92,246,0.24)",
                        }}
                    />

                    <div
                        style={{
                            position: "absolute",
                            inset: 10,
                            borderRadius: "50%",
                            border: "2px solid rgba(56,189,248,0.82)",
                            borderTopColor: "transparent",
                            borderRightColor: "rgba(139,92,246,0.85)",
                            animation: "novaSpin 1s linear infinite",
                        }}
                    />

                    <div
                        style={{
                            position: "absolute",
                            inset: 28,
                            borderRadius: "50%",
                            background:
                                "radial-gradient(circle, rgba(56,189,248,0.30), rgba(139,92,246,0.10))",
                            border: "1px solid rgba(255,255,255,0.12)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            color: "#F8FAFC",
                            fontSize: 24,
                            fontWeight: 900,
                            textShadow: "0 0 18px rgba(56,189,248,0.9)",
                        }}
                    >
                        ✦
                    </div>
                </div>

                <div
                    style={{
                        fontSize: 24,
                        fontWeight: 900,
                        letterSpacing: 3,
                        marginBottom: 8,
                        textShadow:
                            "0 0 24px rgba(139,92,246,0.65), 0 0 42px rgba(56,189,248,0.35)",
                    }}
                >
                    NOVA ID
                </div>

                <div
                    style={{
                        fontSize: 11,
                        fontWeight: 800,
                        letterSpacing: 2,
                        color: "rgba(226,232,240,0.68)",
                        marginBottom: 22,
                    }}
                >
                    INICIANDO SISTEMA BIOMÉTRICO
                </div>

                <div
                    style={{
                        height: 7,
                        borderRadius: 999,
                        background: "rgba(255,255,255,0.10)",
                        overflow: "hidden",
                    }}
                >
                    <div
                        style={{
                            height: "100%",
                            width: "44%",
                            borderRadius: 999,
                            background:
                                "linear-gradient(90deg, #8B5CF6 0%, #38BDF8 100%)",
                            boxShadow: "0 0 18px rgba(56,189,248,0.7)",
                            animation: "novaLoadingBar 1.4s ease-in-out infinite",
                        }}
                    />
                </div>

                <div
                    style={{
                        marginTop: 12,
                        fontSize: 10,
                        letterSpacing: 2,
                        color: "rgba(226,232,240,0.52)",
                        fontFamily: "monospace",
                    }}
                >
                    LOADING INTERFACE...
                </div>
            </div>

            <style>{`
                @keyframes novaSpin {
                    to {
                        transform: rotate(360deg);
                    }
                }

                @keyframes novaLoadingBar {
                    0% {
                        transform: translateX(-120%);
                    }
                    50% {
                        transform: translateX(80%);
                    }
                    100% {
                        transform: translateX(260%);
                    }
                }

                @keyframes novaOrbA {
                    0%, 100% {
                        transform: translate(0, 0) scale(1);
                    }
                    50% {
                        transform: translate(70px, 55px) scale(1.08);
                    }
                }

                @keyframes novaOrbB {
                    0%, 100% {
                        transform: translate(0, 0) scale(1);
                    }
                    50% {
                        transform: translate(-75px, 45px) scale(1.12);
                    }
                }

                @keyframes novaOrbC {
                    0%, 100% {
                        transform: translate(0, 0) scale(1);
                    }
                    50% {
                        transform: translate(45px, -65px) scale(1.08);
                    }
                }
            `}</style>
        </div>
    ),
});

export default function NexusIDClient() {
    return <NexusID />;
}