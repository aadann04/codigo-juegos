// Polizón por cuartos en el celular: tu rol, tu cuarto y quién está ahí, las salidas, tus tareas, y para el
// polizón eliminar y sabotear. En las reuniones, la votación. Se juega siempre en el celular.
import { t } from "@recreo/ui";
import { avatarEmoji, playerColors } from "@recreo/ui";
import { useEffect, useRef, useState } from "react";
import {
  ActError,
  Countdown,
  EstadoFinal,
  HoldToReveal,
  PlayerPicker,
  RematchBar,
  SeatName,
  useAct,
  useBuzz,
  useSonido,
  useSonidoAlSubir,
} from "../../ui/kit.tsx";
import { seatInfo, type SeatInfo } from "../../ui/players.ts";
import type { GameUiProps } from "../../ui/types.ts";
import {
  EMERGENCY_ROOM,
  LIGHTS_ROOM,
  MOVE_MS,
  ROOMS,
  type Room,
} from "../rules.ts";
import type { PolizonPrivate, PolizonPublic } from "../views.ts";
import {
  name,
  RolesSummary,
  roomName,
  SabotageAlert,
  statusText,
  TaskBar,
  VoteTally,
} from "./Comun.tsx";
import { TaskChallenge } from "./Tarea.tsx";
import { Cuarto } from "./escena/Cuarto.tsx";
import { Escuela } from "./escena/Escuela.tsx";
import { Reunion } from "./escena/Reunion.tsx";

function RoleCard({
  priv,
  seats,
}: {
  priv: PolizonPrivate;
  seats: SeatInfo[];
}) {
  return (
    <HoldToReveal testId="pz-rol" compacta aviso={t("polizon.verRol")}>
      {priv.role === "polizon" ? (
        <>
          <strong>{t("polizon.rol.polizon")}</strong>
          <span>
            {priv.partners.length
              ? t("polizon.rol.companero", {
                  nombre: priv.partners.map((i) => name(seats, i)).join(", "),
                })
              : t("polizon.rol.polizonMeta")}
          </span>
        </>
      ) : (
        <>
          <strong>{t("polizon.rol.tripulante")}</strong>
          <span>{t("polizon.rol.tripulanteMeta")}</span>
        </>
      )}
    </HoldToReveal>
  );
}

/** Tu cuarto: la escena con quién está ahí. En el apagón, la tripulación solo ve siluetas. */
function RoomPanel({
  priv,
  seats,
}: {
  priv: PolizonPrivate;
  seats: SeatInfo[];
}) {
  const { sight } = priv;
  return (
    <div className="pz-panel-cuarto">
      {sight.room && (
        <Cuarto
          room={sight.room}
          yo={seats[priv.seat]}
          otros={sight.others}
          cuantos={sight.count}
          cuerpos={sight.bodies}
          cuantosCuerpos={sight.bodyCount}
          seats={seats}
          fantasma={!priv.alive}
        />
      )}
      {sight.others === null ? (
        <p className="muted small">
          {t("polizon.apagonGente", { n: sight.count })}
        </p>
      ) : sight.others.length === 0 ? (
        <p className="muted small">{t("polizon.nadieAqui")}</p>
      ) : (
        <ul className="sr-only" aria-label={t("polizon.aqui")}>
          {sight.others.map((i) => (
            <li key={i}>
              <SeatName seat={seats[i]!} />
            </li>
          ))}
        </ul>
      )}
      {sight.bodyCount > 0 && (
        <p className="pz-body" role="alert">
          {sight.bodies === null
            ? t("polizon.cuerposSinNombre", { n: sight.bodyCount })
            : t("polizon.cuerpos", {
                nombres: sight.bodies.map((i) => name(seats, i)).join(", "),
              })}
        </p>
      )}
    </div>
  );
}

export function Celular({ view, act, rematch, now }: GameUiProps) {
  const { busy, error, send } = useAct(act);
  const [doorsPick, setDoorsPick] = useState(false);
  // Las esperas (eliminar, sabotear, emergencia) se cuentan en pantalla.
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((n) => n + 1), 500);
    return () => clearInterval(id);
  }, []);
  const match = view.match;
  const pub = match?.public as PolizonPublic | undefined;
  const priv = match?.private as PolizonPrivate | null | undefined;
  useBuzz(pub?.phase === "discussion");
  useSonidoAlSubir(priv?.tasks.filter((x) => x.done).length ?? 0, "tareaLista");
  useSonido(priv ? !priv.alive : false, "eliminado");
  useSonido(priv?.myVote != null, "voto");
  if (!match || !pub) return null;
  const seats = seatInfo(view);
  const room = priv?.sight.room ?? null;
  const alive = priv?.alive ?? false;
  const t0 = now();
  const sabotage = pub.sabotage;
  const activeTask = priv?.active
    ? priv.tasks.find((x) => x.spot === priv.active!.spot)
    : undefined;
  // El último cuarto en el que estuviste: de ahí sale el trayecto animado.
  const ultimo = useRef<Room | null>(null);
  if (room) ultimo.current = room;
  const me = priv ? seats[priv.seat] : undefined;
  const yo = me
    ? {
        color: me.color ? (playerColors[me.color] ?? "#fff") : "#fff",
        emoji: me.avatar ? (avatarEmoji[me.avatar] ?? "🙂") : "🙂",
      }
    : undefined;

  const estado =
    pub.phase === "over" && pub.winner ? (
      <EstadoFinal
        testId="pz-estado"
        texto={statusText(pub, seats)}
        tono={
          !priv
            ? "neutral"
            : (priv.role === "polizon") === (pub.winner.team === "polizon")
              ? "gana"
              : "pierde"
        }
      />
    ) : (
      <p className="status-line" role="status" data-testid="pz-estado">
        {statusText(pub, seats)}
      </p>
    );

  return (
    <div className="screen pz-phone">
      <div className="row spread pz-arriba">
        {priv && pub.phase !== "over" ? (
          <RoleCard priv={priv} seats={seats} />
        ) : (
          <span />
        )}
        {priv && !priv.alive && (
          <span className="muted">{t("polizon.eresFantasma")}</span>
        )}
        <Countdown deadline={pub.deadline} now={now} />
      </div>
      {pub.phase !== "play" && (
        <>
          {estado}
          <TaskBar pub={pub} />
        </>
      )}

      {pub.phase === "play" && !priv && (
        <>
          {estado}
          <TaskBar pub={pub} />
        </>
      )}
      {pub.phase === "play" && priv && (
        <>
          <SabotageAlert pub={pub} now={now} />
          {priv.moving ? (
            <>
              <section
                className="pz-panel-mapa pz-mapa-marco"
                data-testid="pz-camino"
              >
                {yo && (
                  <Escuela
                    yo={{
                      ...yo,
                      trayecto: {
                        desde: ultimo.current,
                        hasta: priv.moving.to,
                        ducto: false,
                        ms: Math.min(
                          MOVE_MS,
                          Math.max(0, priv.moving.arriveAt - t0),
                        ),
                      },
                    }}
                    sabotaje={sabotage}
                    apagado={
                      sabotage?.kind === "luces" && priv.role !== "polizon"
                    }
                    enfoque={
                      ultimo.current
                        ? [ultimo.current, priv.moving.to]
                        : [priv.moving.to]
                    }
                  />
                )}
                <div className="pz-sobre arriba">
                  <h3 className="pz-chip">
                    {t("polizon.enCamino", {
                      cuarto: roomName(priv.moving.to),
                    })}
                  </h3>
                  <Countdown deadline={priv.moving.arriveAt} now={now} />
                </div>
              </section>
              {estado}
              <TaskBar pub={pub} />
            </>
          ) : (
            <>
              <section className="pz-panel-mapa" data-testid="pz-cuarto">
                <div className="pz-mapa-marco">
                  {yo && (
                    <Escuela
                      actual={room}
                      salidas={priv.exits}
                      onIr={(to) => void send({ type: "move", to })}
                      yo={{ ...yo, trayecto: null }}
                      sabotaje={sabotage}
                      apagado={
                        sabotage?.kind === "luces" && priv.role !== "polizon"
                      }
                      ductos={priv.role === "polizon" && alive}
                      enfoque={
                        room
                          ? [
                              room,
                              ...priv.exits
                                .filter((e) => !e.vent)
                                .map((e) => e.room),
                            ]
                          : undefined
                      }
                    />
                  )}
                  <div className="pz-sobre arriba">
                    <h3 className="pz-chip">
                      {t("polizon.estasEn", { cuarto: roomName(room ?? "") })}
                    </h3>
                  </div>
                  <div
                    className="pz-sobre abajo pz-salidas"
                    data-testid="pz-salidas"
                    role="group"
                    aria-label={t("polizon.irA")}
                  >
                    {priv.exits.map((e) => (
                      <button
                        key={`${e.room}${e.vent ? "-ducto" : ""}`}
                        className="choice"
                        disabled={busy || e.locked}
                        onClick={() =>
                          void send({
                            type: e.vent ? "vent" : "move",
                            to: e.room,
                          })
                        }
                      >
                        {e.locked ? "🔒 " : ""}
                        {e.vent
                          ? t("polizon.porDucto", { cuarto: roomName(e.room) })
                          : roomName(e.room)}
                      </button>
                    ))}
                  </div>
                </div>
                <RoomPanel priv={priv} seats={seats} />
              </section>
              {estado}
              <TaskBar pub={pub} />
              <p className="pz-honor">
                {alive
                  ? t("polizon.honor.silencio")
                  : t("polizon.honor.fantasma")}
              </p>

              <div className="choices">
                {alive && priv.sight.bodyCount > 0 && (
                  <button
                    className="btn danger"
                    disabled={busy}
                    onClick={() => void send({ type: "report" })}
                  >
                    {t("polizon.reportar")}
                  </button>
                )}
                {alive && room === EMERGENCY_ROOM && (
                  <button
                    className="btn secondary nowrap"
                    disabled={
                      busy ||
                      priv.emergencyUsed ||
                      t0 < pub.emergencyReadyAt ||
                      sabotage !== null
                    }
                    onClick={() => void send({ type: "emergency" })}
                  >
                    {priv.emergencyUsed
                      ? t("polizon.emergenciaUsada")
                      : t0 < pub.emergencyReadyAt
                        ? t("polizon.emergenciaEn", {
                            s: Math.ceil((pub.emergencyReadyAt - t0) / 1000),
                          })
                        : t("polizon.emergencia")}
                  </button>
                )}
                {alive &&
                  sabotage?.kind === "luces" &&
                  room === LIGHTS_ROOM && (
                    <button
                      className="btn primary"
                      disabled={busy}
                      onClick={() => void send({ type: "fixLights" })}
                    >
                      {t("polizon.arreglarLuces")}
                    </button>
                  )}
              </div>

              {priv.killReadyAt !== null && (
                <section className="panel" data-testid="pz-eliminar">
                  <h3>{t("polizon.eliminar")}</h3>
                  {t0 < priv.killReadyAt ? (
                    <p className="muted">
                      {t("polizon.eliminarEn", {
                        s: Math.ceil((priv.killReadyAt - t0) / 1000),
                      })}
                    </p>
                  ) : priv.killTargets.length === 0 ? (
                    <p className="muted">{t("polizon.eliminarNadie")}</p>
                  ) : (
                    <PlayerPicker
                      seats={seats}
                      choices={priv.killTargets}
                      disabled={busy}
                      onPick={(target) => void send({ type: "kill", target })}
                    />
                  )}
                </section>
              )}

              {priv.sabotageReadyAt !== null && (
                <section className="panel" data-testid="pz-sabotear">
                  <h3>{t("polizon.sabotear")}</h3>
                  {sabotage ? (
                    <p className="muted">{t("polizon.sabotajeEnCurso")}</p>
                  ) : t0 < priv.sabotageReadyAt ? (
                    <p className="muted">
                      {t("polizon.sabotearEn", {
                        s: Math.ceil((priv.sabotageReadyAt - t0) / 1000),
                      })}
                    </p>
                  ) : doorsPick ? (
                    <div className="choices">
                      {ROOMS.map((r) => (
                        <button
                          key={r}
                          className="choice"
                          disabled={busy}
                          onClick={() => {
                            setDoorsPick(false);
                            void send({
                              type: "sabotage",
                              kind: "puertas",
                              room: r,
                            });
                          }}
                        >
                          {roomName(r)}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="choices">
                      <button
                        className="choice"
                        disabled={busy}
                        onClick={() =>
                          void send({ type: "sabotage", kind: "luces" })
                        }
                      >
                        {t("polizon.sabotaje.luces")}
                      </button>
                      <button
                        className="choice"
                        disabled={busy}
                        onClick={() =>
                          void send({ type: "sabotage", kind: "alarma" })
                        }
                      >
                        {t("polizon.sabotaje.alarma")}
                      </button>
                      <button
                        className="choice"
                        disabled={busy}
                        onClick={() => setDoorsPick(true)}
                      >
                        {t("polizon.sabotaje.puertas")}
                      </button>
                    </div>
                  )}
                </section>
              )}

              {priv.active && activeTask && (
                <TaskChallenge
                  type={activeTask.type}
                  spot={activeTask.spot}
                  readyAt={priv.active.readyAt}
                  now={now}
                  busy={busy}
                  onFinish={() => void send({ type: "finishTask" })}
                />
              )}

              <section className="panel" data-testid="pz-tareas">
                <h3>
                  {t("polizon.tusTareas", {
                    n: priv.tasks.filter((x) => x.done).length,
                    total: priv.tasks.length,
                  })}
                </h3>
                <ul className="pz-tasks">
                  {priv.tasks.map((x) => (
                    <li key={x.spot} className={x.done ? "done" : ""}>
                      <span>
                        {x.done ? "✓ " : ""}
                        {t(`polizon.tarea.${x.type}`)} · {roomName(x.room)}
                      </span>
                      {!x.done && x.room === room && !priv.active && (
                        <button
                          className="btn primary"
                          disabled={busy}
                          onClick={() =>
                            void send({ type: "startTask", spot: x.spot })
                          }
                        >
                          {t("polizon.hacer")}
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            </>
          )}
        </>
      )}

      {(pub.phase === "discussion" ||
        pub.phase === "voting" ||
        pub.phase === "result") && <Reunion pub={pub} seats={seats} />}

      {pub.phase === "discussion" && (
        <p className="pz-honor">
          {alive ? t("polizon.hablenAhora") : t("polizon.honor.fantasma")}
        </p>
      )}

      {pub.phase === "voting" && priv && (
        <>
          {!alive ? (
            <p className="muted">{t("polizon.fantasmaNoVota")}</p>
          ) : priv.myVote === null ? (
            <>
              <p>{t("polizon.quienEs")}</p>
              <PlayerPicker
                seats={seats}
                choices={pub.dead.flatMap((d, i) =>
                  !d && i !== priv.seat ? [i] : [],
                )}
                disabled={busy}
                onPick={(target) => void send({ type: "vote", target })}
                testId="pz-votar"
              />
              <button
                className="btn secondary"
                disabled={busy}
                onClick={() => void send({ type: "vote", target: "skip" })}
              >
                {t("polizon.saltar")}
              </button>
            </>
          ) : (
            <p className="muted">
              {t("polizon.votaste", {
                por:
                  priv.myVote === "skip"
                    ? t("polizon.saltar")
                    : name(seats, priv.myVote),
                n: pub.voted.filter(Boolean).length,
                total: pub.dead.filter((d) => !d).length,
              })}
            </p>
          )}
        </>
      )}

      {pub.phase === "result" && <VoteTally pub={pub} seats={seats} />}

      {pub.phase === "over" && <RolesSummary pub={pub} seats={seats} />}
      <ActError error={error} />
      {pub.phase === "over" && <RematchBar view={view} rematch={rematch} />}
    </div>
  );
}
