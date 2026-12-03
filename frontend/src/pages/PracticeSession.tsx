import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Card3D } from "../components/Card3D";
import { Layout } from "../components/Layout";
import { cardAudio } from "../lib/cardAudioPlayer";
import { db, type LocalCard } from "../lib/db";
import { useDirection } from "../lib/direction";
import { type PracticeQueue, answerPractice, createPractice } from "../lib/practice";
import { playSound } from "../lib/sound";

/** Every card of a deck, outside the schedule: nothing is recorded. */
export default function PracticeSession() {
  const { deckId } = useParams();
  const id = Number(deckId);
  const [direction] = useDirection();
  const [queue, setQueue] = useState<PracticeQueue<LocalCard> | null>(null);
  const [total, setTotal] = useState(0);
  const [missed, setMissed] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    db.cards
      .where("deck_id")
      .equals(id)
      .filter((c) => !c.deleted)
      .toArray()
      .then((cards) => {
        setQueue(createPractice(cards));
        setTotal(cards.length);
      });
  }, [id]);

  const card = queue?.cards[0] ?? null;
  const onRecto = (direction === "recto_to_verso") !== flipped;
  useEffect(() => {
    if (!card) return;
    cardAudio.play(onRecto ? card.recto_media : card.verso_media);
    return () => cardAudio.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queue?.shown, onRecto]);

  function handleFlip() {
    setFlipped((f) => !f);
    playSound("flip");
  }

  function answer(knew: boolean) {
    if (!queue) return;
    playSound(knew ? "success" : "fail");
    if (!knew) setMissed((m) => m + 1);
    setFlipped(false);
    setQueue(answerPractice(queue, knew));
  }

  if (queue === null) {
    return (
      <Layout title="Entraînement libre">
        <p className="muted">Chargement…</p>
      </Layout>
    );
  }

  if (!card) {
    return (
      <Layout title="Entraînement libre">
        <div className="empty-state">
          <p>{total === 0 ? "Ce deck n'a aucune carte." : "Entraînement terminé !"}</p>
          {total > 0 && (
            <p className="muted">
              {total} carte{total > 1 ? "s" : ""} · {missed} à revoir en cours de séance
            </p>
          )}
          <button className="btn" onClick={() => navigate(`/decks/${id}`)}>
            Retour
          </button>
        </div>
      </Layout>
    );
  }

  const recto = direction === "recto_to_verso";
  const left = queue.cards.length;
  return (
    <Layout title={`Entraînement (${left} restante${left > 1 ? "s" : ""})`}>
      <p className="muted" style={{ textAlign: "center" }}>
        Hors programme : rien n'est enregistré
      </p>
      {/* Keyed per showing: a new card starts on its front, without the flip-back animation revealing its answer. */}
      <Card3D
        key={queue.shown}
        frontText={recto ? card.recto_text : card.verso_text}
        frontMedia={recto ? card.recto_media : card.verso_media}
        backText={recto ? card.verso_text : card.recto_text}
        backMedia={recto ? card.verso_media : card.recto_media}
        flipped={flipped}
        onFlip={handleFlip}
      />
      <div className="review-actions">
        <button className="btn rating-again" onClick={() => answer(false)}>
          À revoir
          <small>en fin de séance</small>
        </button>
        <button className="btn rating-good" onClick={() => answer(true)}>
          Je savais
          <small>retirée</small>
        </button>
      </div>
    </Layout>
  );
}
