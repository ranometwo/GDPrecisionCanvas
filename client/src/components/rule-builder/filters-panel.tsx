import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Filter, Upload, X, Search, Plus, Minus, CalendarIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import type { DateRange } from "react-day-picker";
import type { SimpleCondition, ConditionGroup as ConditionGroupType } from "@/types/rules";

interface FiltersPanelProps {
  onAddCondition: (condition: SimpleCondition) => void;
  onAddGroup: (group: ConditionGroupType) => void;
}

// Mock data for filters (in real implementation, these would come from APIs)
const GEOGRAPHIC_DATA = {
  zones: ["East", "West", "North", "South"],
  regions: ["Maharashtra", "Haryana", "Gujarat", "Karnataka", "Tamil Nadu", "Uttar Pradesh", "West Bengal", "Rajasthan"],
  territories: ["Mumbai", "Delhi", "Bangalore", "Chennai", "Kolkata", "Hyderabad", "Pune", "Ahmedabad", "Lucknow", "Hisar", "Noida"],
  pincodes: Array.from({ length: 100 }, (_, i) => `${110000 + i * 10}`),
};

const PRODUCT_DATA = {
  productGroups: ["Topcoat", "Primer", "Putty", "Distemper", "Emulsion"],
  categories: ["Interior", "Exterior", "Wood Finish", "Metal Paint"],
  subCategories: ["Int. Paints Premium", "Ext. Paints Economy", "Wood Stain", "Metal Primer"],
  productNames: ["Ever Wash", "Royale Play", "Apcolite Premium", "Tractor Emulsion", "Utsav Gold"],
  subBrands: ["Calista", "One", "Premium", "Economy", "Luxury"],
  skuCodes: Array.from({ length: 50 }, (_, i) => `SKU${String(i + 1).padStart(8, '0')}`),
  packVolumes: ["250ml", "500ml", "1ltr", "4ltr", "10ltr", "20ltr"],
};

interface MultiSelectFilterProps {
  title: string;
  options: string[];
  selected: string[];
  onSelectionChange: (selected: string[]) => void;
  placeholder?: string;
  allowCsvUpload?: boolean;
  inclusionMode: 'include' | 'exclude';
  onInclusionModeChange: (mode: 'include' | 'exclude') => void;
  filterKey: string;
}

function MultiSelectFilter({ title, options, selected, onSelectionChange, placeholder, allowCsvUpload, inclusionMode, onInclusionModeChange, filterKey }: MultiSelectFilterProps) {
  const [open, setOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [csvInput, setCsvInput] = useState("");
  const [showCsvInput, setShowCsvInput] = useState(false);

  const filteredOptions = options.filter(option =>
    option.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleCsvUpload = () => {
    const values = csvInput.split(',').map(v => v.trim()).filter(v => v);
    // Store inclusion mode with the selection to pass to parent
    onSelectionChange(values);
    setCsvInput("");
    setShowCsvInput(false);
  };

  const handleToggleSelection = (option: string) => {
    const newSelected = selected.includes(option)
      ? selected.filter(item => item !== option)
      : [...selected, option];
    onSelectionChange(newSelected);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Label className="text-sm font-medium">{title}</Label>
        <div className="flex items-center space-x-2">
          <Select value={inclusionMode} onValueChange={onInclusionModeChange}>
            <SelectTrigger className="w-24 h-6 text-xs" data-testid={`inclusion-mode-${filterKey}`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="include">Include</SelectItem>
              <SelectItem value="exclude">Exclude</SelectItem>
            </SelectContent>
          </Select>
          {allowCsvUpload && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowCsvInput(!showCsvInput)}
              className="h-6 px-2 text-xs"
            >
              <Upload className="w-3 h-3 mr-1" />
              CSV
            </Button>
          )}
        </div>
      </div>
      
      {showCsvInput && (
        <div className="space-y-2 p-2 border rounded">
          <Label className="text-xs">Paste CSV values (comma-separated):</Label>
          <Input
            value={csvInput}
            onChange={(e) => setCsvInput(e.target.value)}
            placeholder="value1, value2, value3..."
            className="h-6 text-xs"
          />
          <div className="flex space-x-2">
            <Button size="sm" onClick={handleCsvUpload} className="h-6 text-xs" data-testid={`csv-apply-${filterKey}`}>
              Apply
            </Button>
            <Button variant="outline" size="sm" onClick={() => setShowCsvInput(false)} className="h-6 text-xs" data-testid={`csv-cancel-${filterKey}`}>
              Cancel
            </Button>
          </div>
        </div>
      )}

      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className="w-full justify-between h-8 text-xs"
          >
            {selected.length > 0 ? `${selected.length} selected` : placeholder || `Select ${title}`}
            <Search className="ml-2 h-3 w-3 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[400px] p-0">
          <Command>
            <CommandInput 
              placeholder={`Search ${title.toLowerCase()}...`} 
              value={searchTerm}
              onValueChange={setSearchTerm}
            />
            <CommandList>
              <CommandEmpty>No options found.</CommandEmpty>
              <CommandGroup>
                <div className="max-h-64 overflow-y-auto">
                  {filteredOptions.map((option) => (
                    <CommandItem
                      key={option}
                      onSelect={() => handleToggleSelection(option)}
                      className="flex items-center space-x-2"
                    >
                      <Checkbox
                        checked={selected.includes(option)}
                        onChange={() => handleToggleSelection(option)}
                      />
                      <span className="text-sm">{option}</span>
                    </CommandItem>
                  ))}
                </div>
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {selected.length > 0 && (
        <div className="flex flex-wrap gap-1 max-h-20 overflow-y-auto">
          {selected.map((item, index) => (
            <Badge key={index} variant="secondary" className="text-xs">
              {inclusionMode === "exclude" && <Minus className="w-3 h-3 mr-1" />}
              {inclusionMode === "include" && <Plus className="w-3 h-3 mr-1" />}
              {item}
              <Button
                variant="ghost"
                size="sm"
                className="h-auto w-auto p-0 ml-1"
                onClick={() => handleToggleSelection(item)}
              >
                <X className="w-3 h-3" />
              </Button>
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}

interface DateRangeFilterProps {
  value: DateRange | undefined;
  onChange: (range: DateRange | undefined) => void;
}

function DateRangeFilter({ value, onChange }: DateRangeFilterProps) {
  const currentYear = new Date().getFullYear();
  
  const setQuarter = (quarter: number, year: number = currentYear) => {
    const quarters = {
      1: { from: new Date(year, 0, 1), to: new Date(year, 2, 31) },
      2: { from: new Date(year, 3, 1), to: new Date(year, 5, 30) },
      3: { from: new Date(year, 6, 1), to: new Date(year, 8, 30) },
      4: { from: new Date(year, 9, 1), to: new Date(year, 11, 31) },
    };
    onChange(quarters[quarter as keyof typeof quarters]);
  };

  return (
    <div className="space-y-2">
      <Label className="text-sm font-medium">Date Range</Label>
      
      {/* Quarter Presets */}
      <div className="space-y-2">
        <Label className="text-xs text-muted-foreground">Quarter Presets for Slab-based Schemes:</Label>
        <div className="grid grid-cols-4 gap-1">
          {[1, 2, 3, 4].map(quarter => (
            <Button
              key={quarter}
              variant="outline"
              size="sm"
              onClick={() => setQuarter(quarter)}
              className="h-6 text-xs"
              data-testid={`quarter-preset-q${quarter}`}
            >
              Q{quarter}
            </Button>
          ))}
        </div>
      </div>
      
      <Popover>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            className={cn(
              "w-full justify-start text-left font-normal h-8 text-xs",
              !value && "text-muted-foreground"
            )}
            data-testid="date-range-picker"
          >
            <CalendarIcon className="mr-2 h-3 w-3" />
            {value?.from ? (
              value.to ? (
                <>
                  {format(value.from, "LLL dd, y")} -{" "}
                  {format(value.to, "LLL dd, y")}
                </>
              ) : (
                format(value.from, "LLL dd, y")
              )
            ) : (
              <span>Pick a date range</span>
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            initialFocus
            mode="range"
            defaultMonth={value?.from}
            selected={value}
            onSelect={onChange}
            numberOfMonths={2}
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}

export default function FiltersPanel({ onAddCondition, onAddGroup }: FiltersPanelProps) {
  const [selectedZones, setSelectedZones] = useState<string[]>([]);
  const [selectedRegions, setSelectedRegions] = useState<string[]>([]);
  const [selectedTerritories, setSelectedTerritories] = useState<string[]>([]);
  const [selectedPincodes, setSelectedPincodes] = useState<string[]>([]);
  
  const [selectedProductGroups, setSelectedProductGroups] = useState<string[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedSubCategories, setSelectedSubCategories] = useState<string[]>([]);
  const [selectedProductNames, setSelectedProductNames] = useState<string[]>([]);
  const [selectedSubBrands, setSelectedSubBrands] = useState<string[]>([]);
  const [selectedSkuCodes, setSelectedSkuCodes] = useState<string[]>([]);
  const [selectedPackVolumes, setSelectedPackVolumes] = useState<string[]>([]);
  
  // Track inclusion modes for each filter type
  const [inclusionModes, setInclusionModes] = useState<Record<string, 'include' | 'exclude'>>({
    zones: 'include',
    regions: 'include',
    territories: 'include',
    pincodes: 'include',
    productGroups: 'include',
    categories: 'include',
    subCategories: 'include',
    productNames: 'include',
    subBrands: 'include',
    skuCodes: 'include',
    packVolumes: 'include',
  });
  
  const [dateRange, setDateRange] = useState<DateRange | undefined>();

  const createConditionFromFilter = (field: string, values: string[], filterKey: string) => {
    if (values.length === 0) return;

    const operator = inclusionModes[filterKey] === 'include' ? 'IN' : 'NOT_IN';
    const condition: SimpleCondition = {
      id: `filter_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      field,
      operator,
      values: values,
    };

    onAddCondition(condition);
  };

  const applyFilters = () => {
    // Geographic filters
    if (selectedZones.length > 0) createConditionFromFilter('zone', selectedZones, 'zones');
    if (selectedRegions.length > 0) createConditionFromFilter('region', selectedRegions, 'regions');
    if (selectedTerritories.length > 0) createConditionFromFilter('territory', selectedTerritories, 'territories');
    if (selectedPincodes.length > 0) createConditionFromFilter('pincode', selectedPincodes, 'pincodes');

    // Product filters
    if (selectedProductGroups.length > 0) createConditionFromFilter('product_group', selectedProductGroups, 'productGroups');
    if (selectedCategories.length > 0) createConditionFromFilter('category', selectedCategories, 'categories');
    if (selectedSubCategories.length > 0) createConditionFromFilter('sub_category', selectedSubCategories, 'subCategories');
    if (selectedProductNames.length > 0) createConditionFromFilter('product_name', selectedProductNames, 'productNames');
    if (selectedSubBrands.length > 0) createConditionFromFilter('sub_brand', selectedSubBrands, 'subBrands');
    if (selectedSkuCodes.length > 0) createConditionFromFilter('sku_code', selectedSkuCodes, 'skuCodes');
    if (selectedPackVolumes.length > 0) createConditionFromFilter('pack_volume', selectedPackVolumes, 'packVolumes');

    // Date range filter
    if (dateRange?.from && dateRange?.to) {
      const startCondition: SimpleCondition = {
        id: `date_start_${Date.now()}`,
        field: 'purchase_date',
        operator: '>=',
        value: dateRange.from.toISOString(),
      };
      const endCondition: SimpleCondition = {
        id: `date_end_${Date.now()}`,
        field: 'purchase_date',
        operator: '<=',
        value: dateRange.to.toISOString(),
      };
      onAddCondition(startCondition);
      onAddCondition(endCondition);
    }

    // Clear all selections after applying
    clearAllFilters();
  };

  const clearAllFilters = () => {
    setSelectedZones([]);
    setSelectedRegions([]);
    setSelectedTerritories([]);
    setSelectedPincodes([]);
    setSelectedProductGroups([]);
    setSelectedCategories([]);
    setSelectedSubCategories([]);
    setSelectedProductNames([]);
    setSelectedSubBrands([]);
    setSelectedSkuCodes([]);
    setSelectedPackVolumes([]);
    setDateRange(undefined);
    // Reset inclusion modes to default
    setInclusionModes({
      zones: 'include',
      regions: 'include',
      territories: 'include',
      pincodes: 'include',
      productGroups: 'include',
      categories: 'include',
      subCategories: 'include',
      productNames: 'include',
      subBrands: 'include',
      skuCodes: 'include',
      packVolumes: 'include',
    });
  };

  const hasActiveFilters = [
    selectedZones, selectedRegions, selectedTerritories, selectedPincodes,
    selectedProductGroups, selectedCategories, selectedSubCategories,
    selectedProductNames, selectedSubBrands, selectedSkuCodes, selectedPackVolumes
  ].some(arr => arr.length > 0) || (dateRange?.from && dateRange?.to);

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline" size="sm" className="text-xs" data-testid="advanced-filters-trigger">
          <Filter className="w-3 h-3 mr-1" />
          Advanced Filters
          {hasActiveFilters && (
            <Badge variant="secondary" className="ml-2 h-4 w-4 p-0 text-xs">
              !
            </Badge>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-[500px] sm:w-[540px]">
        <SheetHeader>
          <SheetTitle>Advanced Filters</SheetTitle>
          <SheetDescription>
            Configure filters for large datasets with inclusion/exclusion logic and CSV upload support
          </SheetDescription>
        </SheetHeader>
        
        <div className="mt-6 space-y-6">
          <Tabs defaultValue="geographic" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="geographic">Geographic</TabsTrigger>
              <TabsTrigger value="product">Product</TabsTrigger>
              <TabsTrigger value="temporal">Date Range</TabsTrigger>
            </TabsList>
            
            <TabsContent value="geographic" className="space-y-4">
              <MultiSelectFilter
                title="Zone"
                options={GEOGRAPHIC_DATA.zones}
                selected={selectedZones}
                onSelectionChange={setSelectedZones}
                placeholder="Select zones"
                inclusionMode={inclusionModes.zones}
                onInclusionModeChange={(mode) => setInclusionModes(prev => ({ ...prev, zones: mode }))}
                filterKey="zones"
              />
              
              <MultiSelectFilter
                title="Region (States)"
                options={GEOGRAPHIC_DATA.regions}
                selected={selectedRegions}
                onSelectionChange={setSelectedRegions}
                placeholder="Select regions"
                allowCsvUpload
                inclusionMode={inclusionModes.regions}
                onInclusionModeChange={(mode) => setInclusionModes(prev => ({ ...prev, regions: mode }))}
                filterKey="regions"
              />
              
              <MultiSelectFilter
                title="Trade TTY (Territory)"
                options={GEOGRAPHIC_DATA.territories}
                selected={selectedTerritories}
                onSelectionChange={setSelectedTerritories}
                placeholder="Select territories"
                allowCsvUpload
                inclusionMode={inclusionModes.territories}
                onInclusionModeChange={(mode) => setInclusionModes(prev => ({ ...prev, territories: mode }))}
                filterKey="territories"
              />
              
              <MultiSelectFilter
                title="Pincode"
                options={GEOGRAPHIC_DATA.pincodes}
                selected={selectedPincodes}
                onSelectionChange={setSelectedPincodes}
                placeholder="Select pincodes"
                allowCsvUpload
                inclusionMode={inclusionModes.pincodes}
                onInclusionModeChange={(mode) => setInclusionModes(prev => ({ ...prev, pincodes: mode }))}
                filterKey="pincodes"
              />
            </TabsContent>
            
            <TabsContent value="product" className="space-y-4">
              <MultiSelectFilter
                title="Product Group"
                options={PRODUCT_DATA.productGroups}
                selected={selectedProductGroups}
                onSelectionChange={setSelectedProductGroups}
                placeholder="Select product groups"
                inclusionMode={inclusionModes.productGroups}
                onInclusionModeChange={(mode) => setInclusionModes(prev => ({ ...prev, productGroups: mode }))}
                filterKey="productGroups"
              />
              
              <MultiSelectFilter
                title="Category"
                options={PRODUCT_DATA.categories}
                selected={selectedCategories}
                onSelectionChange={setSelectedCategories}
                placeholder="Select categories"
                inclusionMode={inclusionModes.categories}
                onInclusionModeChange={(mode) => setInclusionModes(prev => ({ ...prev, categories: mode }))}
                filterKey="categories"
              />
              
              <MultiSelectFilter
                title="Sub-category"
                options={PRODUCT_DATA.subCategories}
                selected={selectedSubCategories}
                onSelectionChange={setSelectedSubCategories}
                placeholder="Select sub-categories"
                inclusionMode={inclusionModes.subCategories}
                onInclusionModeChange={(mode) => setInclusionModes(prev => ({ ...prev, subCategories: mode }))}
                filterKey="subCategories"
              />
              
              <MultiSelectFilter
                title="Product Name"
                options={PRODUCT_DATA.productNames}
                selected={selectedProductNames}
                onSelectionChange={setSelectedProductNames}
                placeholder="Select product names"
                allowCsvUpload
                inclusionMode={inclusionModes.productNames}
                onInclusionModeChange={(mode) => setInclusionModes(prev => ({ ...prev, productNames: mode }))}
                filterKey="productNames"
              />
              
              <MultiSelectFilter
                title="Sub-Brand"
                options={PRODUCT_DATA.subBrands}
                selected={selectedSubBrands}
                onSelectionChange={setSelectedSubBrands}
                placeholder="Select sub-brands"
                inclusionMode={inclusionModes.subBrands}
                onInclusionModeChange={(mode) => setInclusionModes(prev => ({ ...prev, subBrands: mode }))}
                filterKey="subBrands"
              />
              
              <MultiSelectFilter
                title="SKU Code"
                options={PRODUCT_DATA.skuCodes}
                selected={selectedSkuCodes}
                onSelectionChange={setSelectedSkuCodes}
                placeholder="Select SKU codes"
                allowCsvUpload
                inclusionMode={inclusionModes.skuCodes}
                onInclusionModeChange={(mode) => setInclusionModes(prev => ({ ...prev, skuCodes: mode }))}
                filterKey="skuCodes"
              />
              
              <MultiSelectFilter
                title="Pack Volume"
                options={PRODUCT_DATA.packVolumes}
                selected={selectedPackVolumes}
                onSelectionChange={setSelectedPackVolumes}
                placeholder="Select pack volumes"
                inclusionMode={inclusionModes.packVolumes}
                onInclusionModeChange={(mode) => setInclusionModes(prev => ({ ...prev, packVolumes: mode }))}
                filterKey="packVolumes"
              />
            </TabsContent>
            
            <TabsContent value="temporal" className="space-y-4">
              <DateRangeFilter
                value={dateRange}
                onChange={setDateRange}
              />
              <div className="text-sm text-muted-foreground">
                Date range filters are relevant for slab-based schemes that run for quarters. 
                For instant schemes like lucky draws, date range filtering may not be applicable.
              </div>
            </TabsContent>
          </Tabs>
          
          <div className="flex space-x-2 pt-4 border-t">
            <Button 
              onClick={applyFilters} 
              disabled={!hasActiveFilters} 
              className="flex-1"
              data-testid="apply-filters"
            >
              Apply Filters
            </Button>
            <Button 
              variant="outline" 
              onClick={clearAllFilters} 
              disabled={!hasActiveFilters}
              data-testid="clear-all-filters"
            >
              Clear All
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}