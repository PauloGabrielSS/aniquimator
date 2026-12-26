import React from "react";
import { Button } from "@/components/ui/button";

interface CustomHeaderProps {
  headerText: string;
  buttonText?: string;
  onButtonClick?: () => void;
  isEditMode?: boolean;
}

/** Rótulo pequeno em caixa alta com uma linha abaixo (cabeçalho de grupo de feitiços). */
const CustomHeader2: React.FC<CustomHeaderProps> = ({ headerText, buttonText, onButtonClick, isEditMode }) => (
  <div className="tw mb-2.5 flex items-center justify-between gap-2 border-b px-0.5 pb-1.5 pt-1 text-muted-foreground">
    <h2 className="m-0 text-[0.72rem] font-bold uppercase tracking-[0.06em]">{headerText}</h2>
    {isEditMode && buttonText && onButtonClick && (
      <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={onButtonClick}>
        {buttonText}
      </Button>
    )}
  </div>
);

export default CustomHeader2;
