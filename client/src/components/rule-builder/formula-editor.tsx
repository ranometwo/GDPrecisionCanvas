import { useState, useEffect } from "react";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { validateFormula } from "@/lib/rule-engine";

interface FormulaEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export default function FormulaEditor({ value, onChange, placeholder = "Enter formula..." }: FormulaEditorProps) {
  const [validation, setValidation] = useState<{ isValid: boolean; error?: string }>({ isValid: true });

  useEffect(() => {
    if (value.trim()) {
      const result = validateFormula(value);
      setValidation(result);
    } else {
      setValidation({ isValid: true });
    }
  }, [value]);

  return (
    <div className="space-y-2" data-testid="formula-editor">
      <Textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`font-mono text-sm resize-none ${
          !validation.isValid ? 'border-destructive' : ''
        }`}
        rows={2}
        data-testid="formula-textarea"
      />
      
      {!validation.isValid && validation.error && (
        <div className="flex items-center space-x-2">
          <Badge variant="destructive" className="text-xs">
            Error
          </Badge>
          <span className="text-xs text-destructive" data-testid="formula-error">
            {validation.error}
          </span>
        </div>
      )}
      
      {validation.isValid && value.trim() && (
        <Badge variant="outline" className="text-xs bg-green-50 text-green-700" data-testid="formula-valid">
          Valid formula
        </Badge>
      )}
    </div>
  );
}
