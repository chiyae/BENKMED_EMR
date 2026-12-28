import React, { useMemo, useState } from 'react';
import {
  LabTest,
  Patient,
  ClinicSettings,
  LabCatalogItem,
  LabTestParameterTemplate,
  Invoice,
  Encounter,
} from '../types';
import LabReportPrintModal from './LabReportPrintModal';
import {
  LAB_TEST_CATEGORIES,
  ResolvedLabCatalogItem,
  mergeLabCatalog,
} from '../utils/labCatalog';
import { getEffectiveBillingModel, getLabBillingStatus } from '../utils/serviceBilling';
import {
  FlaskConical,
  CheckCircle,
  FileSpreadsheet,
  Clock,
  Beaker,
  ChevronRight,
  Printer,
  Plus,
  Pencil,
  Trash2,
  Search,
  ListChecks,
  X,
  AlertCircle,
} from 'lucide-react';

interface LabModuleProps {
  labTests: LabTest[];
  patients: Patient[];
  invoices?: Invoice[];
  encounters?: Encounter[];
  clinicSettings?: ClinicSettings;
  currency?: string;
  onCompleteLabTest: (
    testId: string,
    parameters: { name: string; value: string; range: string; unit: string }[],
    resultNotes: string
  ) => void;
  onSaveLabCatalog?: (updatedCatalog: LabCatalogItem[]) => void;
  onAddLabOrder?: (patientId: string, testName: string, price: number) => void;
}

const EMPTY_PARAM: LabTestParameterTemplate = { name: '', range: '', unit: '' };

export default function LabModule({
  labTests,
  patients,
  invoices = [],
  encounters = [],
  clinicSettings,
  currency,
  onCompleteLabTest,
  onSaveLabCatalog,
  onAddLabOrder,
}: LabModuleProps) {
  const displayCurrency = currency || clinicSettings?.currency || 'MWK';

  const [activeTab, setActiveTab] = useState<'pending' | 'completed' | 'catalog'>('pending');
  const [selectedTestId, setSelectedTestId] = useState<string | null>(null);
  const [printTest, setPrintTest] = useState<LabTest | null>(null);

  // Results form state
  const [paramValues, setParamValues] = useState<Record<string, string>>({});
  const [resultNotes, setResultNotes] = useState('');

  // Catalog search & filter state
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogCategory, setCatalogCategory] = useState<string>('All');
  const [catalogNotice, setCatalogNotice] = useState('');

  // Add / Edit Catalog Test Modal state
  const [isCatalogModalOpen, setIsCatalogModalOpen] = useState(false);
  const [editingOriginalName, setEditingOriginalName] = useState<string | null>(null);
  const [editingExistingTariffs, setEditingExistingTariffs] = useState<Record<string, number> | undefined>(undefined);
  const [formTestName, setFormTestName] = useState('');
  const [formTestCategory, setFormTestCategory] = useState<string>('Hematology');
  const [formTestPrice, setFormTestPrice] = useState('1000');
  const [formParams, setFormParams] = useState<LabTestParameterTemplate[]>([
    { name: '', range: '', unit: '' },
  ]);
  const [catalogError, setCatalogError] = useState('');

  // Delete confirmation state
  const [pendingDeleteName, setPendingDeleteName] = useState<string | null>(null);

  // Order Test for Patient Modal state
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false);
  const [orderPatientId, setOrderPatientId] = useState('');
  const [orderTestSearch, setOrderTestSearch] = useState('');
  const [orderSelectedTestName, setOrderSelectedTestName] = useState('');
  const [orderError, setOrderError] = useState('');

  const customLabTests = clinicSettings?.customLabTests || [];
  const mergedCatalog = useMemo(
    () => mergeLabCatalog(customLabTests),
    [customLabTests]
  );

  const filteredCatalog = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    return mergedCatalog.filter((item) => {
      const matchesCat =
        catalogCategory === 'All' || (item.category || 'Other') === catalogCategory;
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        (item.category || '').toLowerCase().includes(q) ||
        item.parameters.some((p) => p.name.toLowerCase().includes(q))
      );
    });
  }, [mergedCatalog, catalogSearch, catalogCategory]);

  const filteredOrderTests = useMemo(() => {
    const q = orderTestSearch.trim().toLowerCase();
    if (!q) return mergedCatalog;
    return mergedCatalog.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        (item.category || '').toLowerCase().includes(q)
    );
  }, [mergedCatalog, orderTestSearch]);

  const pendingTests = labTests.filter((t) => t.status === 'ordered');
  const completedTests = labTests.filter((t) => t.status === 'completed');
  const walkInLabPatients = patients.filter(
    (p) => p.status === 'waiting_lab' && !pendingTests.some((t) => t.patientId === p.id)
  );

  const showNotice = (msg: string) => {
    setCatalogNotice(msg);
    setTimeout(() => setCatalogNotice(''), 3500);
  };

  const handleSelectTest = (test: LabTest) => {
    setSelectedTestId(test.id);
    const initialValues: Record<string, string> = {};
    test.parameters.forEach((p) => {
      initialValues[p.name] = p.value || '';
    });
    setParamValues(initialValues);
    setResultNotes(test.resultNotes || '');
  };

  const handleValueChange = (paramName: string, val: string) => {
    setParamValues({
      ...paramValues,
      [paramName]: val,
    });
  };

  const handleSubmitResults = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTestId) return;

    const test = labTests.find((t) => t.id === selectedTestId);
    if (!test) return;

    const updatedParameters = test.parameters.map((p) => ({
      ...p,
      value: paramValues[p.name] || 'N/A',
    }));

    onCompleteLabTest(selectedTestId, updatedParameters, resultNotes);
    setSelectedTestId(null);
    setParamValues({});
    setResultNotes('');
  };

  // --- Catalog CRUD handlers ---
  const openAddCatalogModal = () => {
    setEditingOriginalName(null);
    setEditingExistingTariffs(undefined);
    setFormTestName('');
    setFormTestCategory('Hematology');
    setFormTestPrice('1000');
    setFormParams([{ name: '', range: '', unit: '' }]);
    setCatalogError('');
    setIsCatalogModalOpen(true);
  };

  const openEditCatalogModal = (item: ResolvedLabCatalogItem) => {
    setEditingOriginalName(item.isDefault ? item.name : item.name);
    setEditingExistingTariffs(item.customTariffs);
    setFormTestName(item.name);
    setFormTestCategory(item.category || 'Other');
    setFormTestPrice(String(item.price ?? 0));
    setFormParams(
      item.parameters.length > 0
        ? item.parameters.map((p) => ({ name: p.name, range: p.range, unit: p.unit }))
        : [{ ...EMPTY_PARAM }]
    );
    setCatalogError('');
    setIsCatalogModalOpen(true);
  };

  const handleParamRowChange = (
    idx: number,
    field: keyof LabTestParameterTemplate,
    value: string
  ) => {
    setFormParams((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, [field]: value } : row))
    );
  };

  const handleAddParamRow = () => {
    setFormParams((prev) => [...prev, { ...EMPTY_PARAM }]);
  };

  const handleRemoveParamRow = (idx: number) => {
    setFormParams((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev));
  };

  const handleSaveCatalogTest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSaveLabCatalog) return;
    setCatalogError('');

    const trimmedName = formTestName.trim();
    if (!trimmedName) {
      setCatalogError('Please enter a lab test name.');
      return;
    }

    const parsedPrice = formTestPrice.trim() === '' ? 0 : Number(formTestPrice);
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setCatalogError('Price must be 0 or a positive number.');
      return;
    }

    const cleanParams = formParams
      .map((p) => ({
        name: p.name.trim(),
        range: p.range.trim() || 'Normal',
        unit: p.unit.trim(),
      }))
      .filter((p) => p.name.length > 0);

    if (cleanParams.length === 0) {
      setCatalogError('Add at least one result parameter (e.g. Result, Hemoglobin, Antigen).');
      return;
    }

    const duplicate = customLabTests.some(
      (t) =>
        t.name.toLowerCase().trim() === trimmedName.toLowerCase() &&
        t.name.toLowerCase().trim() !== (editingOriginalName || '').toLowerCase().trim()
    );
    if (duplicate) {
      setCatalogError(`"${trimmedName}" already exists in the lab catalog.`);
      return;
    }

    const newItem: LabCatalogItem = {
      name: trimmedName,
      price: Math.round(parsedPrice * 100) / 100,
      category: formTestCategory || 'Other',
      parameters: cleanParams,
      ...(editingExistingTariffs ? { customTariffs: editingExistingTariffs } : {}),
    };

    const existingIdx = editingOriginalName
      ? customLabTests.findIndex(
          (t) => t.name.toLowerCase().trim() === editingOriginalName.toLowerCase().trim()
        )
      : -1;

    const nextList =
      existingIdx >= 0
        ? customLabTests.map((t, idx) => (idx === existingIdx ? newItem : t))
        : [newItem, ...customLabTests];

    onSaveLabCatalog(nextList);
    setIsCatalogModalOpen(false);
    showNotice(
      existingIdx >= 0
        ? `Updated "${trimmedName}" in the lab catalog.`
        : `Added "${trimmedName}" to the lab catalog. It is now available for Doctors, Lab, and Billing.`
    );
  };

  const handleConfirmDeleteCatalogTest = (name: string) => {
    if (!onSaveLabCatalog) return;
    const nextList = customLabTests.filter(
      (t) => t.name.toLowerCase().trim() !== name.toLowerCase().trim()
    );
    onSaveLabCatalog(nextList);
    setPendingDeleteName(null);
    showNotice(`Removed "${name}" from custom lab catalog.`);
  };

  // --- Direct Lab Order handlers ---
  const openOrderModal = (patientId?: string) => {
    setOrderPatientId(patientId || walkInLabPatients[0]?.id || '');
    setOrderTestSearch('');
    setOrderSelectedTestName(mergedCatalog[0]?.name || '');
    setOrderError('');
    setIsOrderModalOpen(true);
  };

  const handleSubmitOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onAddLabOrder) return;
    setOrderError('');

    if (!orderPatientId) {
      setOrderError('Please select a patient.');
      return;
    }
    const chosenTest = mergedCatalog.find((t) => t.name === orderSelectedTestName);
    if (!chosenTest) {
      setOrderError('Please select a lab test from the catalog.');
      return;
    }

    onAddLabOrder(orderPatientId, chosenTest.name, chosenTest.price);
    setIsOrderModalOpen(false);
    setActiveTab('pending');
    showNotice(`Ordered "${chosenTest.name}" and added it to the pending lab queue.`);
  };

  const currentTest = labTests.find((t) => t.id === selectedTestId);
  const currentPatient = currentTest ? patients.find((p) => p.id === currentTest.patientId) : null;

  return (
    <div className="space-y-6">
      {/* Tab Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-700">
        <div className="flex gap-1 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => {
              setActiveTab('pending');
              setSelectedTestId(null);
            }}
            className={`flex items-center gap-2 py-2.5 px-3.5 text-xs font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'pending'
                ? 'border-[#8D4BD5] text-[#8D4BD5] dark:text-purple-400 dark:border-purple-400'
                : 'border-transparent text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <Beaker className="w-4 h-4" />
            Pending Lab Queue
            {pendingTests.length > 0 && (
              <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-full bg-purple-100 dark:bg-purple-900/70 text-purple-700 dark:text-purple-300">
                {pendingTests.length}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('completed');
              setSelectedTestId(null);
            }}
            className={`flex items-center gap-2 py-2.5 px-3.5 text-xs font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'completed'
                ? 'border-[#8D4BD5] text-[#8D4BD5] dark:text-purple-400 dark:border-purple-400'
                : 'border-transparent text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <CheckCircle className="w-4 h-4" />
            Completed Tests
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('catalog');
              setSelectedTestId(null);
            }}
            className={`flex items-center gap-2 py-2.5 px-3.5 text-xs font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'catalog'
                ? 'border-[#8D4BD5] text-[#8D4BD5] dark:text-purple-400 dark:border-purple-400'
                : 'border-transparent text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <ListChecks className="w-4 h-4" />
            Test Catalog
            <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
              {mergedCatalog.length}
            </span>
          </button>
        </div>

        <div className="flex items-center gap-2 pb-1.5">
          {onAddLabOrder && (
            <button
              type="button"
              onClick={() => openOrderModal()}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-bold transition-all cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Order Test
            </button>
          )}
          {onSaveLabCatalog && (
            <button
              type="button"
              onClick={openAddCatalogModal}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-xs font-bold transition-all cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Test to Catalog
            </button>
          )}
        </div>
      </div>

      {catalogNotice && (
        <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 text-xs font-semibold">
          <CheckCircle className="w-4 h-4 shrink-0" />
          <span>{catalogNotice}</span>
        </div>
      )}

      {activeTab === 'catalog' ? (
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs overflow-hidden">
          <div className="p-4 bg-purple-50/50 dark:bg-purple-950/40 border-b border-purple-100 dark:border-purple-900/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-purple-800 dark:text-purple-300 font-semibold text-sm flex items-center gap-2">
                <ListChecks className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                Laboratory Test Catalog & Result Templates
              </h3>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                Tests added here sync automatically with Doctor ordering, OTC Billing, and Admin tariff pricing.
              </p>
            </div>
            {onSaveLabCatalog && (
              <button
                type="button"
                onClick={openAddCatalogModal}
                className="flex items-center justify-center gap-1.5 px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-xs font-bold transition-all cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                New Lab Test
              </button>
            )}
          </div>

          {/* Search & Category Filter */}
          <div className="p-3 border-b border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row gap-2 bg-slate-50/50 dark:bg-slate-900/40">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={catalogSearch}
                onChange={(e) => setCatalogSearch(e.target.value)}
                placeholder="Search test name, category, or parameter..."
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-purple-500"
              />
            </div>
            <select
              value={catalogCategory}
              onChange={(e) => setCatalogCategory(e.target.value)}
              className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-purple-500"
            >
              <option value="All">All Categories</option>
              {LAB_TEST_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {filteredCatalog.length === 0 ? (
            <div className="p-10 text-center text-slate-400 dark:text-slate-500">
              <FlaskConical className="w-10 h-10 mx-auto stroke-1 mb-2 text-slate-300 dark:text-slate-600" />
              <p className="text-xs">No lab tests match your filter.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-700 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <th className="py-2.5 px-4">Test Name</th>
                    <th className="py-2.5 px-3">Category</th>
                    <th className="py-2.5 px-3">Result Parameters & Normal Range</th>
                    <th className="py-2.5 px-3 text-right">Fee ({displayCurrency})</th>
                    <th className="py-2.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                  {filteredCatalog.map((item) => {
                    const isDeleting = pendingDeleteName === item.name;
                    return (
                      <tr
                        key={item.name}
                        className="hover:bg-slate-50/60 dark:hover:bg-slate-700/40 align-top"
                      >
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2 flex-wrap">
                            <span>{item.name}</span>
                            {item.isDefault ? (
                              <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-300">
                                Standard
                              </span>
                            ) : (
                              <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-purple-100 dark:bg-purple-900/70 text-purple-700 dark:text-purple-300">
                                Custom
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {item.category || 'Other'}
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex flex-wrap gap-1.5">
                            {item.parameters.map((param, idx) => (
                              <span
                                key={`${item.name}-${param.name}-${idx}`}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 text-[10px] font-mono text-slate-700 dark:text-slate-300"
                              >
                                <strong className="font-semibold">{param.name}:</strong>
                                <span className="text-slate-500 dark:text-slate-400">
                                  {param.range}
                                  {param.unit ? ` ${param.unit}` : ''}
                                </span>
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          {Number(item.price || 0).toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          {isDeleting ? (
                            <div className="inline-flex items-center gap-1.5">
                              <span className="text-[10px] text-rose-600 dark:text-rose-400 font-semibold">
                                Remove?
                              </span>
                              <button
                                type="button"
                                onClick={() => handleConfirmDeleteCatalogTest(item.name)}
                                className="px-2 py-1 rounded bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-bold cursor-pointer"
                              >
                                Yes
                              </button>
                              <button
                                type="button"
                                onClick={() => setPendingDeleteName(null)}
                                className="px-2 py-1 rounded border border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 text-[10px] font-semibold cursor-pointer"
                              >
                                No
                              </button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1">
                              {onSaveLabCatalog && (
                                <button
                                  type="button"
                                  onClick={() => openEditCatalogModal(item)}
                                  className="p-1.5 rounded-lg text-purple-600 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-950/60 transition-colors cursor-pointer"
                                  title={item.isDefault ? 'Customize standard test' : 'Edit lab test'}
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                              )}
                              {onSaveLabCatalog && !item.isDefault && (
                                <button
                                  type="button"
                                  onClick={() => setPendingDeleteName(item.name)}
                                  className="p-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/60 transition-colors cursor-pointer"
                                  title="Remove custom lab test"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left main: Tests list */}
          <div className="lg:col-span-2 space-y-4">
            {activeTab === 'pending' && (
              <div className="space-y-4">
                {walkInLabPatients.length > 0 && (
                  <div className="bg-white dark:bg-slate-800 rounded-xl border border-teal-200 dark:border-teal-800 shadow-xs overflow-hidden">
                    <div className="px-4 py-2.5 bg-teal-50/70 dark:bg-teal-950/40 border-b border-teal-100 dark:border-teal-900 flex items-center justify-between">
                      <span className="text-teal-800 dark:text-teal-300 font-semibold text-xs uppercase tracking-wider flex items-center gap-1.5">
                        <Beaker className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                        Reception-Routed Lab Queue (Awaiting Test Request Selection)
                      </span>
                      <span className="text-[11px] font-mono bg-white dark:bg-slate-800 px-2 py-0.5 rounded border border-teal-200 dark:border-teal-800 text-teal-700 dark:text-teal-300 font-bold">
                        {walkInLabPatients.length} Waiting
                      </span>
                    </div>
                    <div className="divide-y divide-slate-100 dark:divide-slate-700/60">
                      {walkInLabPatients.map((p) => (
                        <div
                          key={p.id}
                          className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs"
                        >
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-bold text-slate-900 dark:text-slate-100">
                                {p.name}
                              </span>
                              <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                                {p.id}
                              </span>
                              {p.queueNumber && (
                                <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800">
                                  {p.queueNumber}
                                </span>
                              )}
                              {p.priority === 'urgent' && (
                                <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300">
                                  Urgent
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                              {p.gender} • {p.ageValue ?? p.age}{' '}
                              {p.ageUnit === 'months' ? 'Mos' : 'Yrs'} • {p.phone}
                              {p.visitType ? ` • ${p.visitType.replace('_', '-')}` : ''}
                            </div>
                          </div>
                          {onAddLabOrder && (
                            <button
                              type="button"
                              onClick={() => openOrderModal(p.id)}
                              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-[11px] font-bold transition-all cursor-pointer shrink-0"
                            >
                              <Plus className="w-3 h-3" />
                              Select Test
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs overflow-hidden">
                  <div className="p-4 bg-purple-50/50 dark:bg-purple-950/40 border-b border-purple-100 dark:border-purple-900/50 flex items-center justify-between">
                    <span className="text-purple-800 dark:text-purple-300 font-semibold text-sm flex items-center gap-2">
                      <FlaskConical className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                      Diagnostic Investigations Ordered
                    </span>
                    <span className="text-xs font-mono bg-white dark:bg-slate-800 px-2 py-0.5 rounded border border-purple-100 dark:border-purple-800 text-purple-700 dark:text-purple-300 font-medium">
                      {pendingTests.length} Pending
                    </span>
                  </div>

                  {pendingTests.length === 0 ? (
                    <div className="p-12 text-center text-slate-400 dark:text-slate-500">
                      <Clock className="w-12 h-12 mx-auto stroke-1 mb-3 text-slate-300 dark:text-slate-600" />
                      <p className="text-sm">No pending laboratory requests at the moment.</p>
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100 dark:divide-slate-700/60">
                      {pendingTests.map((test) => {
                        const patient = patients.find((p) => p.id === test.patientId);
                        const isSelected = selectedTestId === test.id;
                        const isOtcLab =
                          test.id.startsWith('L-OTC-') || test.orderedBy?.startsWith('OTC');
                        return (
                          <div
                            key={test.id}
                            className={`p-4 transition-all hover:bg-slate-50/60 dark:hover:bg-slate-700/50 flex items-center justify-between ${
                              isSelected
                                ? 'bg-purple-50/30 dark:bg-purple-900/30 border-l-4 border-purple-600 dark:border-purple-400 pl-3'
                                : ''
                            }`}
                          >
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <h4 className="font-semibold text-sm text-slate-900 dark:text-slate-100">
                                  {test.testName}
                                </h4>
                                <span className="text-[10px] bg-purple-100 dark:bg-purple-900 text-purple-700 dark:text-purple-300 px-2 py-0.2 rounded-full font-mono font-bold">
                                  {test.id}
                                </span>
                                {isOtcLab && (
                                  <span className="text-[10px] bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 px-2 py-0.5 rounded-full font-semibold">
                                    OTC Lab-Only
                                  </span>
                                )}
                              </div>
                              <p className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                                Patient:{' '}
                                <span className="font-semibold text-slate-700 dark:text-slate-200">
                                  {patient?.name || 'Unknown'}
                                </span>{' '}
                                ({patient?.id}) • Ordered by {test.orderedBy}
                              </p>
                              <p className="text-[10px] text-slate-400 dark:text-slate-500 font-mono mt-0.5">
                                Ordered At: {test.orderedAt.slice(11, 16)} (Today)
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleSelectTest(test)}
                              className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                isSelected
                                  ? 'bg-purple-600 dark:bg-purple-500 text-white'
                                  : 'bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 hover:bg-purple-100 dark:hover:bg-purple-900/80'
                              }`}
                            >
                              Perform Test
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'completed' && (
              <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs overflow-hidden">
                <div className="p-4 bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
                  <span className="text-slate-800 dark:text-slate-200 font-semibold text-sm flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    Completed Lab Logs (Today)
                  </span>
                  <span className="text-xs font-mono bg-white dark:bg-slate-800 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300">
                    {completedTests.length} Recorded
                  </span>
                </div>

                {completedTests.length === 0 ? (
                  <div className="p-12 text-center text-slate-400 dark:text-slate-500">
                    <FileSpreadsheet className="w-12 h-12 mx-auto stroke-1 mb-3 text-slate-300 dark:text-slate-600" />
                    <p className="text-sm">No completed tests logged today yet.</p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-700/60">
                    {completedTests.map((test) => {
                      const patient = patients.find((p) => p.id === test.patientId);
                      const isOtcLab =
                        test.id.startsWith('L-OTC-') || test.orderedBy?.startsWith('OTC');
                      return (
                        <div
                          key={test.id}
                          className="p-4 space-y-2 hover:bg-slate-50/50 dark:hover:bg-slate-700/50"
                        >
                          <div className="flex justify-between items-start">
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <h4 className="font-semibold text-sm text-slate-900 dark:text-slate-100">
                                  {test.testName}
                                </h4>
                                <span className="text-[9px] bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 px-2 py-0.2 rounded font-mono font-bold">
                                  COMPLETED
                                </span>
                                {isOtcLab && (
                                  <span className="text-[9px] bg-teal-50 dark:bg-teal-950/70 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 px-2 py-0.2 rounded font-semibold">
                                    OTC Lab-Only
                                  </span>
                                )}
                              </div>
                              <p className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                                Patient:{' '}
                                <span className="font-semibold text-slate-700 dark:text-slate-200">
                                  {patient?.name}
                                </span>{' '}
                                ({patient?.id}) • Tested by {test.conductedBy}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] text-slate-400 dark:text-slate-500 font-mono">
                                {test.completedAt?.slice(11, 16)}
                              </span>
                              <button
                                type="button"
                                onClick={() => setPrintTest(test)}
                                className="px-2.5 py-1 bg-purple-50 dark:bg-purple-950/60 hover:bg-purple-100 dark:hover:bg-purple-900/80 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800 rounded-lg text-[11px] font-bold transition-all flex items-center gap-1 cursor-pointer"
                              >
                                <Printer className="w-3 h-3" />
                                <span>Print Report</span>
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-50 dark:bg-slate-900/50 p-2.5 rounded-xl border border-slate-200/50 dark:border-slate-700/50">
                            {test.parameters.map((p, i) => (
                              <div
                                key={i}
                                className="text-[11px] font-mono border-r last:border-0 border-slate-200 dark:border-slate-700/50 pr-2 last:pr-0"
                              >
                                <p className="text-slate-400 dark:text-slate-400 truncate">
                                  {p.name}
                                </p>
                                <p className="font-bold text-slate-800 dark:text-slate-200">
                                  {p.value}{' '}
                                  <span className="text-[9px] font-normal text-slate-400 dark:text-slate-500">
                                    {p.unit}
                                  </span>
                                </p>
                                <p className="text-[9px] text-slate-400 dark:text-slate-500 italic">
                                  Range: {p.range}
                                </p>
                              </div>
                            ))}
                          </div>
                          {test.resultNotes && (
                            <p className="text-xs italic text-slate-600 dark:text-slate-300 bg-amber-50/50 dark:bg-amber-950/30 p-2 rounded border border-amber-100/30 dark:border-amber-900/30">
                              <strong>Summary Findings:</strong> {test.resultNotes}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right column: Form entry panel */}
          <div className="space-y-4">
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs p-4">
              <h3 className="font-bold text-slate-800 dark:text-slate-200 text-sm mb-4 flex items-center gap-2 border-b border-slate-100 dark:border-slate-700 pb-2">
                <Beaker className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                Laboratorian Worksheet
              </h3>

              {selectedTestId && currentTest && currentPatient ? (() => {
                const activeEnc = [...encounters]
                  .filter(e => e.patientId === currentPatient.id && e.status !== 'completed' && e.status !== 'discharged')
                  .sort((a, b) => Date.parse(b.checkInTime) - Date.parse(a.checkInTime))[0];
                const labBilling = getLabBillingStatus(currentPatient.id, currentTest, invoices, {
                  billingModel: getEffectiveBillingModel(activeEnc, clinicSettings),
                  allowInsuredBypass: clinicSettings?.allowInsuredBypassUpfrontPayment !== false,
                });
                return (
                <form
                  onSubmit={(e) => {
                    if (!labBilling.canProceed) {
                      e.preventDefault();
                      return;
                    }
                    handleSubmitResults(e);
                  }}
                  className="space-y-4"
                >
                  <div className="p-3.5 bg-purple-50/50 dark:bg-purple-950/40 rounded-xl border border-purple-100/50 dark:border-purple-900/50 space-y-1">
                    <p className="text-[10px] font-mono font-bold text-purple-700 dark:text-purple-300 uppercase tracking-wider">
                      Test Ordered
                    </p>
                    <h4 className="font-bold text-sm text-purple-900 dark:text-purple-200">
                      {currentTest.testName}
                    </h4>
                    <p className="text-xs text-purple-800 dark:text-purple-300 font-mono">
                      Patient: {currentPatient.name} ({currentPatient.id})
                    </p>
                  </div>

                  {!labBilling.canProceed && (
                    <div className="flex items-start gap-2 p-3 rounded-lg bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200 text-xs">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-bold">Payment Required Before Processing</p>
                        <p className="text-[11px] opacity-90">
                          Per-service billing is active. Patient must settle {displayCurrency} {labBilling.amountDue.toLocaleString()} at the cashier before this test can be completed.
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="space-y-3 pt-2">
                    <p className="text-[10px] font-bold text-slate-400 dark:text-slate-400 uppercase tracking-wider font-mono">
                      Log Parameter Values
                    </p>

                    {currentTest.parameters.map((param) => (
                      <div
                        key={param.name}
                        className="space-y-1 p-2 bg-slate-50/50 dark:bg-slate-900/50 rounded-lg border border-slate-200 dark:border-slate-700"
                      >
                        <div className="flex justify-between text-xs">
                          <span className="font-semibold text-slate-700 dark:text-slate-200">
                            {param.name}
                          </span>
                          <span className="text-[10px] text-slate-400 dark:text-slate-400 font-mono">
                            Range: {param.range} {param.unit}
                          </span>
                        </div>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            required
                            disabled={!labBilling.canProceed}
                            placeholder="Measured Value"
                            value={paramValues[param.name] || ''}
                            onChange={(e) => handleValueChange(param.name, e.target.value)}
                            className="w-full text-xs border border-slate-200 dark:border-slate-700 rounded px-2.5 py-1.5 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-purple-500 font-mono disabled:opacity-50"
                          />
                          {param.unit && (
                            <span className="bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-[10px] font-mono flex items-center px-2 rounded border border-slate-200 dark:border-slate-700">
                              {param.unit}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1 font-mono">
                      Lab Findings / Microscopic Remarks
                    </label>
                    <textarea
                      rows={2}
                      disabled={!labBilling.canProceed}
                      placeholder="Describe microscopic features, observations, or warnings..."
                      value={resultNotes}
                      onChange={(e) => setResultNotes(e.target.value)}
                      className="w-full text-xs border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-2 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-purple-500 resize-none disabled:opacity-50"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={!labBilling.canProceed}
                    className={`w-full py-2 rounded-lg text-xs font-bold shadow-sm transition-all flex items-center justify-center gap-1 ${
                      labBilling.canProceed
                        ? 'bg-purple-600 dark:bg-purple-500 hover:bg-purple-700 text-white cursor-pointer'
                        : 'bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    <CheckCircle className="w-4 h-4" />
                    {!labBilling.canProceed
                      ? 'Awaiting Lab Payment at Cashier'
                      : currentTest.id.startsWith('L-OTC-') ||
                        currentTest.orderedBy?.startsWith('OTC')
                        ? 'Save & Complete OTC Lab Result'
                        : 'Save & Release Results to Doctor'}
                  </button>
                </form>
                );
              })() : (
                <div className="text-center py-12 text-slate-400 dark:text-slate-500">
                  <FlaskConical className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-600 mb-2" />
                  <p className="text-xs">
                    Select an investigation from the pending list on the left to begin compiling values and remarks.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Lab Test Catalog Modal */}
      {isCatalogModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-xl bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="px-5 py-3.5 bg-purple-50/70 dark:bg-purple-950/50 border-b border-purple-100 dark:border-purple-900/60 flex items-center justify-between">
              <h3 className="text-sm font-bold text-purple-900 dark:text-purple-200 flex items-center gap-2">
                <FlaskConical className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                {editingOriginalName ? `Edit Lab Test: ${editingOriginalName}` : 'Add New Lab Test'}
              </h3>
              <button
                type="button"
                onClick={() => setIsCatalogModalOpen(false)}
                className="p-1 rounded hover:bg-purple-100 dark:hover:bg-purple-900/60 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveCatalogTest} className="p-5 space-y-4 overflow-y-auto">
              {catalogError && (
                <div className="px-3 py-2 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold">
                  {catalogError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                    Test Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formTestName}
                    onChange={(e) => setFormTestName(e.target.value)}
                    placeholder="e.g. Liver Function Test (LFT), HbA1c, HIV Rapid Test"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                    Category
                  </label>
                  <select
                    value={formTestCategory}
                    onChange={(e) => setFormTestCategory(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-purple-500"
                  >
                    {LAB_TEST_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                    Standard Fee ({displayCurrency}) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={formTestPrice}
                    onChange={(e) => setFormTestPrice(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-purple-500"
                  />
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-700">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    Result Parameters & Reference Ranges *
                  </label>
                  <button
                    type="button"
                    onClick={handleAddParamRow}
                    className="flex items-center gap-1 text-[11px] font-bold text-purple-600 dark:text-purple-400 hover:underline cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    Add Parameter
                  </button>
                </div>

                <div className="space-y-2">
                  {formParams.map((param, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-12 gap-2 items-center bg-slate-50 dark:bg-slate-900/50 p-2 rounded-lg border border-slate-200 dark:border-slate-700"
                    >
                      <input
                        type="text"
                        placeholder="Parameter (e.g. Hb)"
                        value={param.name}
                        onChange={(e) => handleParamRowChange(idx, 'name', e.target.value)}
                        className="col-span-5 px-2 py-1.5 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-purple-500"
                      />
                      <input
                        type="text"
                        placeholder="Normal range"
                        value={param.range}
                        onChange={(e) => handleParamRowChange(idx, 'range', e.target.value)}
                        className="col-span-4 px-2 py-1.5 text-xs font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-purple-500"
                      />
                      <input
                        type="text"
                        placeholder="Unit"
                        value={param.unit}
                        onChange={(e) => handleParamRowChange(idx, 'unit', e.target.value)}
                        className="col-span-2 px-2 py-1.5 text-xs font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-purple-500"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveParamRow(idx)}
                        disabled={formParams.length === 1}
                        className="col-span-1 flex justify-center text-slate-400 hover:text-rose-600 disabled:opacity-30 cursor-pointer"
                        title="Remove parameter"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setIsCatalogModalOpen(false)}
                  className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-600 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold cursor-pointer"
                >
                  {editingOriginalName ? 'Save Changes' : 'Add Lab Test'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Order Test for Patient Modal */}
      {isOrderModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-md bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xl overflow-hidden">
            <div className="px-5 py-3.5 bg-teal-50/70 dark:bg-teal-950/50 border-b border-teal-100 dark:border-teal-900/60 flex items-center justify-between">
              <h3 className="text-sm font-bold text-teal-900 dark:text-teal-200 flex items-center gap-2">
                <Beaker className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                Order Lab Test for Patient
              </h3>
              <button
                type="button"
                onClick={() => setIsOrderModalOpen(false)}
                className="p-1 rounded hover:bg-teal-100 dark:hover:bg-teal-900/60 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitOrder} className="p-5 space-y-4">
              {orderError && (
                <div className="px-3 py-2 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold">
                  {orderError}
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                  Select Patient *
                </label>
                <select
                  required
                  value={orderPatientId}
                  onChange={(e) => setOrderPatientId(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-teal-500"
                >
                  <option value="">-- Choose a patient --</option>
                  {patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.id})
                      {p.status === 'waiting_lab' ? ' — Waiting Lab' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                  Search & Select Lab Test *
                </label>
                <input
                  type="text"
                  value={orderTestSearch}
                  onChange={(e) => setOrderTestSearch(e.target.value)}
                  placeholder="Filter tests..."
                  className="w-full mb-2 px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-teal-500"
                />
                <select
                  required
                  value={orderSelectedTestName}
                  onChange={(e) => setOrderSelectedTestName(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-teal-500"
                >
                  {filteredOrderTests.map((t) => (
                    <option key={t.name} value={t.name}>
                      {t.name} — {displayCurrency} {Number(t.price || 0).toLocaleString()}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setIsOrderModalOpen(false)}
                  className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-600 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold cursor-pointer"
                >
                  Add to Lab Queue
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Official Laboratory Report Print Modal */}
      <LabReportPrintModal
        isOpen={printTest !== null}
        onClose={() => setPrintTest(null)}
        labTest={printTest}
        patient={printTest ? patients.find((p) => p.id === printTest.patientId) || null : null}
        clinicSettings={clinicSettings}
      />
    </div>
  );
}
