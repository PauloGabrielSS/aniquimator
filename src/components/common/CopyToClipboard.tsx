import { Button } from '@mui/material';
import { toast } from "@/components/shell/toast";
import ContentCopyOutlinedIcon from '@mui/icons-material/ContentCopyOutlined';
import { useTranslate } from "../../translation/translate";

interface CopyToClipboardProps {
  textToCopy: string;
}

const CopyToClipboard: React.FC<CopyToClipboardProps> = ({ textToCopy }) => {
  const { t } = useTranslate();

  const handleClick = () => {
    navigator.clipboard.writeText(textToCopy).then(
      () => toast.success(t("Copied to Clipboard!")),
      () => toast.error("Não foi possível copiar")
    );
  };

  return (
    <Button variant="outlined" onClick={handleClick}>
      <ContentCopyOutlinedIcon />
    </Button>
  );
};

export default CopyToClipboard;
