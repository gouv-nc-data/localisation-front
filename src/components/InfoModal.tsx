import Modal from 'react-bootstrap/Modal';
import { LuX } from "react-icons/lu";


export type InfoTopic = "cert" | "poi" | "cadastre";

const TOPICS: Record<InfoTopic, { title: string, body: string }> = {
  cert: {
    title: "Certification des adresses",
    body: "Une adresse est certifiée lorsqu’elle est officiellement communiquée par la commune et respecte les règles du référentiel. La certification s’applique uniquement aux adresses, et non aux autres types de points, comme les numéros de lots cadastraux."
  },
  poi: {
    title: "Points d’intérêt",
    body: "Les points d’intérêt référencent des équipements ou des lieux (par exemple des cimetières). Leur présence ne constitue pas une certification d’adresse."
  },
  cadastre: {
    title: "Parcelles cadastrales",
    body: "Les informations cadastrales identifient une parcelle (NIC, section, numéro de lot, surface). Le point cartographique n’est pas nécessairement une adresse postale."
  }
};


interface InfoModalProps {
  topic: InfoTopic | null;
  onClose: () => void;
}

const InfoModal: React.FC<InfoModalProps> = ({ topic, onClose }) => {

  const content = topic ? TOPICS[topic] : null;

  return (
    <Modal show={topic !== null} onHide={onClose} centered animation={false} dialogClassName="info-modal" contentClassName="info-modal-content" aria-labelledby="info-modal-title">
      <div className="info-modal-head">
        <Modal.Title as="h2" id="info-modal-title">{content?.title}</Modal.Title>
        <button type="button" className="icon-button" onClick={onClose} aria-label="Fermer">
          <LuX size={18} aria-hidden="true" />
        </button>
      </div>
      <p>{content?.body}</p>
      <button type="button" className="act-btn act-btn--primary info-modal-done" onClick={onClose}>
        Compris
      </button>
    </Modal>
  );
};


export default InfoModal;
