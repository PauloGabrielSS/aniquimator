import RareErrataNotice from "./RareErrataNotice";
import React, { useRef } from "react";
import { useTheme } from "@mui/material/styles";
import { useTranslate } from "../../../translation/translate";
import useUploadJSON from "../../../hooks/useUploadJSON";
import EquipmentInventory from "./EquipmentInventory";
import GearEditor from "./GearEditor";
import CustomWeaponEditor from "./customWeapons/CustomWeaponEditor";

/** Mantém a posição escolhida em "Organizar" quando o item é editado. */
// Salvar a edição não pode perder a posição do item (ordem e coluna da galeria).
const keepOrder = (old, next) => {
  const pos = {};
  if (old?.order != null && next?.order == null) pos.order = old.order;
  if (old?.gallery && !next?.gallery) pos.gallery = old.gallery;
  // Espaços de tecnosfera, origem do item raro e marcas da forma mágica.
  ["techId", "techSlot", "rare", "fromForm", "formStowed", "formType"].forEach((k) => {
    if (old?.[k] !== undefined && next?.[k] === undefined) pos[k] = old[k];
  });
  return next && Object.keys(pos).length ? { ...next, ...pos } : next;
};


export default function EditPlayerEquipment({ player, setPlayer, isEditMode }) {
  const { t } = useTranslate();
  const theme = useTheme();
  const secondary = theme.palette.secondary.main;

  const [openNewWeapon, setOpenNewWeapon] = React.useState(false);
  const [editWeaponIndex, setEditWeaponIndex] = React.useState(null);
  const [weapon, setWeapon] = React.useState(null);

  const [openNewCustomWeapon, setOpenNewCustomWeapon] = React.useState(false);
  const [editCustomWeaponIndex, setEditCustomWeaponIndex] = React.useState(null);
  const [customWeapon, setCustomWeapon] = React.useState(null);

  const [openNewArmor, setOpenNewArmor] = React.useState(false);
  const [editArmorIndex, setEditArmorIndex] = React.useState(null);
  const [armor, setArmor] = React.useState(null);

  const [openNewShields, setOpenNewShields] = React.useState(false);
  const [editShieldIndex, setEditShieldIndex] = React.useState(null);
  const [shields, setShields] = React.useState(null);

  const [openNewAccessory, setOpenNewAccessory] = React.useState(false);
  const [editAccessoryIndex, setEditAccessoryIndex] = React.useState(null);
  const [accessory, setAccessory] = React.useState(null);

  // FILE UPLOAD
  const fileInputRef = useRef(null);

  const { handleFileUpload } = useUploadJSON((data) => {
    if (data && data.dataType) {
      switch (data.dataType) {
        case "weapon":
          if (data.customizations) {
            // This is a custom weapon
            handleAddCustomWeapon(data);
          } else {
            // This is a regular weapon
            handleAddWeapon(data);
          }
          break;
        case "armor":
          handleAddArmor(data);
          break;
        case "shield":
          handleAddShield(data);
          break;
        case "accessory":
          handleAddAccessory(data);
          break;
        default:
          console.warn("Unknown equipment type:", data.dataType);
      }
    }
  });

  const handleUploadJSON = () => {
    fileInputRef.current.click();
  };

  // OPEN MODALS
  const handleOpenNewWeapon = () => {
    setWeapon(null);
    setEditWeaponIndex(null);
    setOpenNewWeapon(true);
  };

  const handleOpenNewCustomWeapon = () => {
    setCustomWeapon(null);
    setEditCustomWeaponIndex(null);
    setOpenNewCustomWeapon(true);
  };

  const handleOpenNewArmor = () => {
    setArmor(null);
    setEditArmorIndex(null);
    setOpenNewArmor(true);
  };

  const handleOpenNewShield = () => {
    setShields(null);
    setEditShieldIndex(null);
    setOpenNewShields(true);
  };

  const handleOpenNewAccessory = () => {
    setAccessory(null);
    setEditAccessoryIndex(null);
    setOpenNewAccessory(true);
  };

  // CLOSE MODALS
  const handleCloseNewWeapon = () => {
    setOpenNewWeapon(false);
    setWeapon(null);
    setEditWeaponIndex(null);
  };

  const handleCloseNewCustomWeapon = () => {
    setOpenNewCustomWeapon(false);
    setCustomWeapon(null);
    setEditCustomWeaponIndex(null);
  };

  const handleCloseNewArmor = () => {
    setOpenNewArmor(false);
    setArmor(null);
    setEditArmorIndex(null);
  };

  const handleCloseNewShield = () => {
    setOpenNewShields(false);
    setShields(null);
    setEditShieldIndex(null);
  };

  const handleCloseNewAccessory = () => {
    setOpenNewAccessory(false);
    setAccessory(null);
    setEditAccessoryIndex(null);
  };

  // ADD NEW
  const handleAddWeapon = (newWeapon) => {
    const updatedWeapons = [...(player.weapons || []), newWeapon];
    setPlayer({ ...player, weapons: updatedWeapons });
  };

  const handleAddCustomWeapon = (newCustomWeapon) => {
    const updatedCustomWeapons = [...(player.customWeapons || []), newCustomWeapon];
    setPlayer({ ...player, customWeapons: updatedCustomWeapons });
  };

  const handleAddArmor = (newArmor) => {
    const updatedArmors = [...(player.armor || []), newArmor];
    setPlayer({ ...player, armor: updatedArmors });
  };

  const handleAddShield = (newShields) => {
    const updatedShields = [...(player.shields || []), newShields];
    setPlayer({ ...player, shields: updatedShields });
  };

  const handleAddAccessory = (newAccessory) => {
    const updatedAccessories = [...(player.accessories || []), newAccessory];
    setPlayer({ ...player, accessories: updatedAccessories });
  };

  // DELETE
  const handleDeleteWeapon = (index) => {
    const updatedWeapons = (player.weapons || []).filter((_, i) => i !== index);
    setPlayer({ ...player, weapons: updatedWeapons });
  };

  const handleDeleteCustomWeapon = (index) => {
    const updatedCustomWeapons = (player.customWeapons || []).filter((_, i) => i !== index);
    setPlayer({ ...player, customWeapons: updatedCustomWeapons });
  };

  const handleDeleteArmor = (index) => {
    const updatedArmors = (player.armor || []).filter((_, i) => i !== index);
    setPlayer({ ...player, armor: updatedArmors });
  };

  const handleDeleteShield = (index) => {
    const updatedShields = (player.shields || []).filter((_, i) => i !== index);
    setPlayer({ ...player, shields: updatedShields });
  };

  const handleDeleteAccessory = (index) => {
    const updatedAccessories = (player.accessories || []).filter(
      (_, i) => i !== index
    );
    setPlayer({ ...player, accessories: updatedAccessories });
  };

  // EDIT
  const handleEditWeapon = (index) => {
    setWeapon(player.weapons[index]);
    setEditWeaponIndex(index);
    setOpenNewWeapon(true);
  };

  const handleEditCustomWeapon = (index) => {
    setCustomWeapon(player.customWeapons[index]);
    setEditCustomWeaponIndex(index);
    setOpenNewCustomWeapon(true);
  };

  const handleEditArmor = (index) => {
    setArmor(player.armor[index]);
    setEditArmorIndex(index);
    setOpenNewArmor(true);
  };

  const handleEditShield = (index) => {
    setShields(player.shields[index]);
    setEditShieldIndex(index);
    setOpenNewShields(true);
  };

  const handleEditAccessory = (index) => {
    setAccessory(player.accessories[index]);
    setEditAccessoryIndex(index);
    setOpenNewAccessory(true);
  };

  // SAVE
  const handleSaveWeapon = (updatedWeapon) => {
    if (editWeaponIndex !== null) {
      const updatedWeapons = (player.weapons || []).map((weapon, i) =>
        i === editWeaponIndex ? keepOrder(weapon, updatedWeapon) : weapon
      );
      setPlayer({ ...player, weapons: updatedWeapons });
    } else {
      handleAddWeapon(updatedWeapon);
    }
    setOpenNewWeapon(false);
  };

  const handleSaveCustomWeapon = (updatedCustomWeapon) => {
    if (editCustomWeaponIndex !== null) {
      const updatedCustomWeapons = (player.customWeapons || []).map((customWeapon, i) =>
        i === editCustomWeaponIndex ? keepOrder(customWeapon, updatedCustomWeapon) : customWeapon
      );
      setPlayer({ ...player, customWeapons: updatedCustomWeapons });
    } else {
      handleAddCustomWeapon(updatedCustomWeapon);
    }
    setOpenNewCustomWeapon(false);
  };

  const handleSaveArmor = (updatedArmor) => {
    if (editArmorIndex !== null) {
      const updatedArmors = (player.armor || []).map((armor, i) =>
        i === editArmorIndex ? keepOrder(armor, updatedArmor) : armor
      );
      setPlayer({ ...player, armor: updatedArmors });
    } else {
      handleAddArmor(updatedArmor);
    }
    setOpenNewArmor(false);
  };

  const handleSaveShield = (updatedShield) => {
    if (editShieldIndex !== null) {
      const updatedShields = (player.shields || []).map((shield, i) =>
        i === editShieldIndex ? keepOrder(shield, updatedShield) : shield
      );
      setPlayer({ ...player, shields: updatedShields });
    } else {
      handleAddShield(updatedShield);
    }
    setOpenNewShields(false);
  };

  const handleSaveAccessory = (updatedAccessory) => {
    if (editAccessoryIndex !== null) {
      const updatedAccessories = (player.accessories || []).map(
        (accessory, i) =>
          i === editAccessoryIndex ? keepOrder(accessory, updatedAccessory) : accessory
      );
      setPlayer({ ...player, accessories: updatedAccessories });
    } else {
      handleAddAccessory(updatedAccessory);
    }
    setOpenNewAccessory(false);
  };

  // TOGGLE EQUIPPED
  const handleEquipWeapon = (updatedWeapons) => {
    // PlayerWeapons passes the full updated weapons array
    let updatedCustomWeapons = player.customWeapons || [];
    
    // Check if any weapon is being equipped for the first time
    const previousWeapons = player.weapons || [];
    const newlyEquippedWeapon = updatedWeapons.find((weapon, index) => {
      const previousWeapon = previousWeapons[index];
      return weapon.isEquipped && (!previousWeapon || !previousWeapon.isEquipped);
    });
    
    // If a weapon is being equipped (not just unequipped), unequip all custom weapons
    if (newlyEquippedWeapon) {
      updatedCustomWeapons = updatedCustomWeapons.map(cw => ({ ...cw, isEquipped: false }));
    }
    
    setPlayer({ 
      ...player, 
      weapons: updatedWeapons,
      customWeapons: updatedCustomWeapons 
    });
  };

  const handleEquipCustomWeapon = (updatedCustomWeapons, updatedWeapons, updatedShields) => {
    // Custom weapons are always two-handed, so when equipping one, unequip all other weapons
    const updatedPlayer = { ...player, customWeapons: updatedCustomWeapons };
    
    // If we need to update other equipment types
    if (updatedWeapons) {
      updatedPlayer.weapons = updatedWeapons;
    }
    if (updatedShields) {
      updatedPlayer.shields = updatedShields;
    }
    
    setPlayer(updatedPlayer);
  };

  const handleEquipArmor = (armorIndex) => {
    // Toggle equipped armor (armor.isEquipped)
    const updatedArmors = (player.armor || []).map((armor, i) =>
      i === armorIndex ? { ...armor, isEquipped: !armor.isEquipped } : armor
    );
    setPlayer({ ...player, armor: updatedArmors });
  };

  const handleEquipShield = (shieldsIndex) => {
    // Toggle equipped shields (shields.isEquipped)
    const updatedShields = (player.shields || []).map((shields, i) =>
      i === shieldsIndex
        ? { ...shields, isEquipped: !shields.isEquipped }
        : shields
    );
    setPlayer({ ...player, shields: updatedShields });
  };

  const handleEquipAccessory = (accessoryIndex) => {
    // Toggle equipped accessory (accessory.isEquipped)
    const updatedAccessories = (player.accessories || []).map((accessory, i) =>
      i === accessoryIndex
        ? { ...accessory, isEquipped: !accessory.isEquipped }
        : accessory
    );
    setPlayer({ ...player, accessories: updatedAccessories });
  };

  return (
    <>
      <RareErrataNotice player={player} setPlayer={setPlayer} isEditMode={isEditMode} />
      <EquipmentInventory
        player={player}
        setPlayer={setPlayer}
        isEditMode={isEditMode}
        onAdd={(kind) =>
          ({ weapon: handleOpenNewWeapon, custom: handleOpenNewCustomWeapon, armor: handleOpenNewArmor, shield: handleOpenNewShield, accessory: handleOpenNewAccessory })[kind]()
        }
        onEdit={(kind, i) =>
          ({ weapon: handleEditWeapon, custom: handleEditCustomWeapon, armor: handleEditArmor, shield: handleEditShield, accessory: handleEditAccessory })[kind](i)
        }
        onDelete={(kind, i) =>
          ({ weapon: handleDeleteWeapon, custom: handleDeleteCustomWeapon, armor: handleDeleteArmor, shield: handleDeleteShield, accessory: handleDeleteAccessory })[kind](i)
        }
        onUpload={handleUploadJSON}
      />
      <input
        ref={fileInputRef}
        type="file"
        accept=".json"
        style={{ display: "none" }}
        onChange={handleFileUpload}
      />
      {/* Modals */}
      <GearEditor
        kind="weapon"
        open={openNewWeapon}
        item={weapon}
        onClose={handleCloseNewWeapon}
        onSave={handleSaveWeapon}
        onDelete={editWeaponIndex !== null ? () => handleDeleteWeapon(editWeaponIndex) : undefined}
      />
      <CustomWeaponEditor
        open={openNewCustomWeapon}
        item={customWeapon}
        onClose={handleCloseNewCustomWeapon}
        onSave={handleSaveCustomWeapon}
        onDelete={editCustomWeaponIndex !== null ? () => handleDeleteCustomWeapon(editCustomWeaponIndex) : undefined}
      />
      <GearEditor
        kind="armor"
        open={openNewArmor}
        item={armor}
        onClose={handleCloseNewArmor}
        onSave={handleSaveArmor}
        onDelete={editArmorIndex !== null ? () => handleDeleteArmor(editArmorIndex) : undefined}
      />
      <GearEditor
        kind="shield"
        open={openNewShields}
        item={shields}
        onClose={handleCloseNewShield}
        onSave={handleSaveShield}
        onDelete={editShieldIndex !== null ? () => handleDeleteShield(editShieldIndex) : undefined}
      />
      <GearEditor
        kind="accessory"
        open={openNewAccessory}
        item={accessory}
        onClose={handleCloseNewAccessory}
        onSave={handleSaveAccessory}
        onDelete={editAccessoryIndex !== null ? () => handleDeleteAccessory(editAccessoryIndex) : undefined}
      />
    </>
  );
}
