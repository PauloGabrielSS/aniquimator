import React from "react";
import { Typography, Button } from "@mui/material";
import { useCustomTheme } from '../../hooks/useCustomTheme';

interface CustomHeaderProps {
  headerText: string;
  buttonText?: string; // Optional button text
  onButtonClick?: () => void; // Optional button click handler
  isEditMode?: boolean;
}

const CustomHeader2: React.FC<CustomHeaderProps> = ({ headerText, buttonText, onButtonClick, isEditMode }) => {
  const theme = useCustomTheme();
  const isDarkMode = theme.mode === "dark";

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      fontFamily: 'Inter, system-ui, sans-serif',
      fontWeight: 600,
      fontSize: '1em',
      borderRadius: '10px',
      paddingRight: '8px',
      paddingLeft: '17px',
      paddingTop: '5px',
      paddingBottom: '5px',
      color: isDarkMode ? "white" : "black",
      textAlign: 'left',
      marginBottom: '10px',
      backgroundColor: theme.ternary,
      backgroundSize: '100% 100%',
      backgroundRepeat: 'no-repeat',
    }}>
      <Typography variant="h2" sx={{fontSize: '1rem', fontFamily: 'inherit', fontWeight: 600}}>
        {headerText}
      </Typography>
      {isEditMode && (buttonText && onButtonClick) && (
        <Button variant="outlined" size="small" onClick={onButtonClick} sx={{height: "30px", fontSize: '0.85em'}}>
          {buttonText}
        </Button>
      )}
    </div>
  );
};

export default CustomHeader2;
