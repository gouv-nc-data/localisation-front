import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { LuCheck } from "react-icons/lu";



const TOAST_DURATION = 2500;

interface ToastContextProps {
  showToast: (message: string) => void;
  copyText: (text: string, message?: string) => Promise<void>;
}

interface ToastProviderProps {
    children: ReactNode;
}

const ToastContext = createContext<ToastContextProps | null>(null);

export const ToastProvider: React.FC<ToastProviderProps> = ({ children }) => {

  const [message, setMessage] = useState<string>("Copié !");
  const [visible, setVisible] = useState<boolean>(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const showToast = useCallback((newMessage: string) => {
    setMessage(newMessage);
    setVisible(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setVisible(false), TOAST_DURATION);
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  const copyText = useCallback(async (value: string, successMessage: string = "Copié !") => {
    try {
      await navigator.clipboard.writeText(value);
      showToast(successMessage);
    } catch {
      // Contexte non sécurisé ou permission refusée : copie via un champ temporaire
      const area = document.createElement("textarea");
      area.value = value;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      const done = document.execCommand("copy");
      area.remove();
      showToast(done ? successMessage : "Copie indisponible dans ce navigateur");
    }
  }, [showToast]);

  return (
    <ToastContext.Provider value={{ showToast, copyText }}>
      {children}
      <div className={`app-toast ${visible ? "show" : ""}`} role="status">
        <LuCheck size={16} aria-hidden="true" />
        <span>{message}</span>
      </div>
    </ToastContext.Provider>
  );
};


export const useToast = () => {
    const context = useContext(ToastContext);
    if (!context) {
      throw new Error("useToast doit être utilisé dans un ToastProvider");
    }
    return context;
};
