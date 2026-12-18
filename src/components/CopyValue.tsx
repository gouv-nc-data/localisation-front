import { LuCopy } from "react-icons/lu";
import { useToast } from '../contexts/ToastContext';


interface CopyValueProps{
    value: string | number;
    label?: string;
}

const CopyValue: React.FC<CopyValueProps> = ({ value, label = "Copier" }) => {

    const { copyText } = useToast();

    const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
        e.stopPropagation();
        copyText(String(value), "Information copiée !");
    };

    return(
        <button type="button"
                className="button-copy"
                aria-label={label}
                title={label}
                onClick={handleClick}
        >
            <LuCopy size={16} aria-hidden="true" />
        </button>
    )
};


export default CopyValue;
