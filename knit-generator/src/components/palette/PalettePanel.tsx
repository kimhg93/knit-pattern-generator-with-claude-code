import { useState } from 'react';
import { useStore } from '../../stores/useStore';

export function PalettePanel() {
  const { project, selectedColorId, setSelectedColorId, addColor, updateColor, removeColor } =
    useStore();
  const [newColorName, setNewColorName] = useState('');

  const handleAddColor = () => {
    const newId =
      project.palette.length > 0 ? Math.max(...project.palette.map((c) => c.id)) + 1 : 1;

    addColor({
      id: newId,
      name: newColorName || `color${newId}`,
      hex: '#' + Math.floor(Math.random() * 16777215).toString(16),
    });
    setNewColorName('');
  };

  return (
    <div className="palette-panel">
      <h3>Palette</h3>

      <div className="palette-colors">
        {project.palette.map((color) => (
          <div
            key={color.id}
            className={`palette-color ${selectedColorId === color.id ? 'selected' : ''}`}
            onClick={() => setSelectedColorId(color.id)}
          >
            <div className="color-preview" style={{ backgroundColor: color.hex }} />
            <div className="color-info">
              <input
                type="text"
                value={color.name}
                onChange={(e) => updateColor(color.id, color.hex, e.target.value)}
                onClick={(e) => e.stopPropagation()}
              />
              <input
                type="color"
                value={color.hex}
                onChange={(e) => updateColor(color.id, e.target.value, color.name)}
                onClick={(e) => e.stopPropagation()}
              />
            </div>
            {color.id !== 0 && (
              <button
                className="remove-color"
                onClick={(e) => {
                  e.stopPropagation();
                  removeColor(color.id);
                }}
                title="Remove color"
              >
                ×
              </button>
            )}
          </div>
        ))}
      </div>

      <div className="add-color">
        <input
          type="text"
          value={newColorName}
          onChange={(e) => setNewColorName(e.target.value)}
          placeholder="Color name"
        />
        <button onClick={handleAddColor}>+ Add Color</button>
      </div>
    </div>
  );
}
