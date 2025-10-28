import React, { useMemo, useState, useEffect } from 'react';
import { apiClient } from '../services/api';
import { useNavigate } from 'react-router-dom';

const FactorySelect = () => {
  // Replace hardcoded factories with dynamic fetch
  const [factories, setFactories] = useState<{ id: string; name: string }[]>([]);
  const [currentFactory, setCurrentFactory] = useState<string | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<string>('');
  const [stageInputs, setStageInputs] = useState<Record<string, any>>({});
  const [gradingRejectionId, setGradingRejectionId] = useState<string | null>(null);
  const [currentStageIndex, setCurrentStageIndex] = useState(0);
  const [gradingRejectionInput, setGradingRejectionInput] = useState<any>({});
  const [gradingRejectionSaved, setGradingRejectionSaved] = useState(false);
  const [savedStages, setSavedStages] = useState<Record<string, boolean>>({}); // Track saved stages
  const [requisitionForm, setRequisitionForm] = useState({
    requestNo: '',
    productName: '',
    rawMaterial: '',
    quantity: '',
  });
  const [requisitionSaved, setRequisitionSaved] = useState(false);
  const [requisitionList, setRequisitionList] = useState<any[]>([]); // Store all requisitions
  const [dispatchInputs, setDispatchInputs] = useState<Record<number, { dispatchQty: string, remarks: string }>>({});
  const [dropdownOptions, setDropdownOptions] = useState<{
    products: string[];
    rawMaterials: string[];
  }>({
    products: [],
    rawMaterials: [],
  });

  const [productStages, setProductStages] = useState<string[]>([]);
  const [stageParameters, setStageParameters] = useState<string[]>([]);

  const navigate = useNavigate();

  // Fetch products and raw materials from backend
  useEffect(() => {
    async function fetchDropdownOptions() {
      try {
        const res = await apiClient.get('/dropdown-options');
        setDropdownOptions({
          products: res.data.products || [],
          rawMaterials: res.data.rawMaterials || [],
        });
      } catch (err) {
        setDropdownOptions({ products: [], rawMaterials: [] });
      }
    }
    fetchDropdownOptions();
  }, []);

  // Fetch factories from backend
  useEffect(() => {
    async function fetchFactories() {
      try {
        const res = await apiClient.get('/factories');
        // Assuming API returns [{ id: 1, name: "Factory 1" }, ...]
        setFactories(
          (res.data || []).map((f: any) => ({
            id: String(f.id),
            name: f.name,
          }))
        );
      } catch {
        setFactories([]);
      }
    }
    fetchFactories();
  }, []);

  // Fetch stages for selected product
  useEffect(() => {
    if (!selectedProduct) {
      setProductStages([]);
      return;
    }
    async function fetchStages() {
      try {
        const res = await apiClient.get(`/products/${selectedProduct}/stages`);
        setProductStages(res.data.stages || []);
      } catch {
        setProductStages([]);
      }
    }
    fetchStages();
  }, [selectedProduct]);

  // Only render one stage at a time
  const currentStage = productStages[currentStageIndex];

  // Fetch parameters for current stage
  useEffect(() => {
    if (!currentStage) {
      setStageParameters([]);
      return;
    }
    async function fetchParams() {
      try {
        const res = await apiClient.get(`/stages/${currentStage}/parameters`);
        setStageParameters(res.data.parameters || []);
      } catch {
        setStageParameters([]);
      }
    }
    fetchParams();
  }, [currentStage]);

  // Reset workflow and stage index
  function resetWorkflow() {
    setSelectedProduct('');
    setStageInputs({});
    setGradingRejectionId(null);
    setCurrentStageIndex(0);
    setSavedStages({});
  }

  function updateStageInput(stage: string, patch: Partial<any>) {
    setStageInputs((prev) => ({
      ...prev,
      [stage]: { ...(prev[stage] || {}), ...patch },
    }));
  }

  function handleSave() {
    if (!currentFactory) return;
    if (productStages.length === 0) return;
    // Save logic here (could be localStorage or API)
    alert('Saved (mock)');
    resetWorkflow();
    setCurrentFactory(null);
  }

  // Grading Rejection form handler
  function handleGradingRejectionSave() {
    setGradingRejectionSaved(true);
    alert('Grading Rejection saved (mock)');
    // Optionally, link gradingRejectionInput to the next workflow as needed
  }

  // Add Requisition to Dispatch as a factory in the list
  const factoriesWithGrading = useMemo(
    () => [
      { id: "requisition", name: "Requisition to Dispatch" },
      { id: "grading", name: "Grading Rejection" },
      ...factories,
    ],
    [factories]
  );

  // Save current stage input
  function handleStageSave() {
    if (!currentStage) return;
    setSavedStages(prev => ({ ...prev, [currentStage]: true }));
  }

  // Add a mapping for parameter input types
  const paramInputTypes: Record<string, 'number' | 'text'> = {
    // Common number fields
    'Weight': 'number',
    'Quantity': 'number',
    'Temp': 'number',
    'Time': 'number',
    'Duration': 'number',
    'Size': 'number',
    'Thickness': 'number',
    'Calibration': 'number',
    'Efficiency': 'number',
    'Loss': 'number',
    'Speed': 'number',
    'Humidity': 'number',
    'Seal': 'number',
    'Blade': 'number',
    'Residue': 'number',
    'Uniformity': 'number',
    'Quality': 'number',
    'Rinse': 'number',
    // Add more as needed
    // Default is text
  };

  // Helper to get input type for a parameter
  function getInputType(param: string): 'number' | 'text' {
    // Try to match param with keys in paramInputTypes
    for (const key in paramInputTypes) {
      if (param.toLowerCase().includes(key.toLowerCase())) {
        return paramInputTypes[key];
      }
    }
    return 'text';
  }

  // UI
  if (!currentFactory) {
    return (
      <div className="panel">
        <h2>Select Factory</h2>
        <div className="factories-list">
          {factoriesWithGrading.map(factory => (
            <div
              key={factory.id}
              className="factory-item"
              onClick={() => {
                setCurrentFactory(factory.name);
                resetWorkflow();
              }}
              style={{
                padding: '10px 12px',
                marginBottom: 8,
                border: '1px solid #ccc',
                borderRadius: 6,
                cursor: 'pointer',
                background: '#fff',
                width: 200,
              }}
              title="Click to open"
            >
              {factory.name}
            </div>
          ))}
        </div>
        <button onClick={() => {
          localStorage.removeItem('token');
          navigate('/login', { replace: true });
        }}>Logout</button>
      </div>
    );
  }

  // Show Grading Rejection panel if selected
  if (currentFactory === "Grading Rejection") {
    return (
      <div className="panel">
        <h2>Grading Rejection</h2>
        <div style={{ marginBottom: 24, border: '1px solid #ccc', borderRadius: 6, padding: 16, background: '#f9f9f9', width: 420 }}>
          <div style={{ display: 'grid', gap: 8, gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))' }}>
            {/* Timestamp as first field */}
            <label>
              Timestamp
              <input
                type="datetime-local"
                value={gradingRejectionInput.Timestamp || ''}
                onChange={e => setGradingRejectionInput((i: any) => ({ ...i, Timestamp: e.target.value }))}
              />
            </label>
            {/* Factory dropdown */}
            <label>
              Factory
              <select
                value={gradingRejectionInput.Factory || ''}
                onChange={e => setGradingRejectionInput((i: any) => ({ ...i, Factory: e.target.value }))}
              >
                <option value="">Select factory…</option>
                <option value="f1">f1</option>
                <option value="f2">f2</option>
                <option value="f3">f3</option>
                <option value="f4">f4</option>
                <option value="f5">f5</option>
                <option value="f6">f6</option>
                <option value="f7">f7</option>
                <option value="f8">f8</option>
                <option value="f9">f9</option>
              </select>
            </label>
            <label>
              Source
              <input
                type="text"
                value={gradingRejectionInput.Source || ''}
                onChange={e => setGradingRejectionInput((i: any) => ({ ...i, Source: e.target.value }))}
              />
            </label>
            <label>
              WBT Number
              <input
                type="number"
                value={gradingRejectionInput.WBT_Number === '' || gradingRejectionInput.WBT_Number == null ? '' : gradingRejectionInput.WBT_Number}
                onChange={e => setGradingRejectionInput((i: any) => ({ ...i, WBT_Number: e.target.value === '' ? '' : Number(e.target.value) }))
                }
              />
            </label>
            <label>
              Vehicle No
              <input
                type="text"
                value={gradingRejectionInput.Vehicle_No || ''}
                onChange={e => setGradingRejectionInput((i: any) => ({ ...i, Vehicle_No: e.target.value }))}
              />
            </label>
            <label>
              Sample Weight (kgs)
              <input
                type="number"
                value={gradingRejectionInput.Sample_Weight === '' || gradingRejectionInput.Sample_Weight == null ? '' : gradingRejectionInput.Sample_Weight}
                onChange={e => setGradingRejectionInput((i: any) => ({ ...i, Sample_Weight: e.target.value === '' ? '' : Number(e.target.value) }))
                }
              />
            </label>
            <label>
              Sample Reject %
              <input
                type="number"
                value={gradingRejectionInput.Sample_Reject_Percent === '' || gradingRejectionInput.Sample_Reject_Percent == null ? '' : gradingRejectionInput.Sample_Reject_Percent}
                onChange={e => setGradingRejectionInput((i: any) => ({ ...i, Sample_Reject_Percent: e.target.value === '' ? '' : Number(e.target.value) }))
                }
              />
            </label>
            <label>
              Net Weight
              <input
                type="number"
                value={gradingRejectionInput.Net_Weight === '' || gradingRejectionInput.Net_Weight == null ? '' : gradingRejectionInput.Net_Weight}
                onChange={e => setGradingRejectionInput((i: any) => ({ ...i, Net_Weight: e.target.value === '' ? '' : Number(e.target.value) }))
                }
              />
            </label>
            <label>
              Moisture Content %
              <input
                type="number"
                value={gradingRejectionInput.Moisture_Content_Percent === '' || gradingRejectionInput.Moisture_Content_Percent == null ? '' : gradingRejectionInput.Moisture_Content_Percent}
                onChange={e => setGradingRejectionInput((i: any) => ({ ...i, Moisture_Content_Percent: e.target.value === '' ? '' : Number(e.target.value) }))
                }
              />
            </label>
            <label>
              QC Responsible
              <input
                type="text"
                value={gradingRejectionInput.QC_Responsible || ''}
                onChange={e => setGradingRejectionInput((i: any) => ({ ...i, QC_Responsible: e.target.value }))}
              />
            </label>
            {/* Existing fields */}
            <label>
              Received Date
              <input
                type="datetime-local"
                value={gradingRejectionInput.Received_Date || ''}
                onChange={e => setGradingRejectionInput((i: any) => ({ ...i, Received_Date: e.target.value }))}
              />
            </label>
            {/* Raw material dropdown */}
            <label>
              Raw material 
              <select
                value={gradingRejectionInput.Raw_Material === '' || gradingRejectionInput.Raw_Material == null ? '' : gradingRejectionInput.Raw_Material}
                onChange={e => setGradingRejectionInput((i: any) => ({ ...i, Raw_Material: e.target.value }))}
              >
                <option value="">Select raw material…</option>
                {dropdownOptions.rawMaterials.map((rm) => (
                  <option key={rm} value={rm}>{rm}</option>
                ))}
              </select>
            </label>
            <label>
              Lot Number
              <input
                type="text"
                value={gradingRejectionInput.Lot_Number || ''}
                onChange={e => setGradingRejectionInput((i: any) => ({ ...i, Lot_Number: e.target.value }))}
              />
            </label>
            <label>
              Variety
              <input
                type="text"
                value={gradingRejectionInput.Variety || ''}
                onChange={e => setGradingRejectionInput((i: any) => ({ ...i, Variety: e.target.value }))}
              />
            </label>
            <label>
              Weight before offloading (kg)
              <input
                type="number"
                value={gradingRejectionInput.Weight_Before_Offloading === '' || gradingRejectionInput.Weight_Before_Offloading == null ? '' : gradingRejectionInput.Weight_Before_Offloading}
                onChange={e => setGradingRejectionInput((i: any) => ({ ...i, Weight_Before_Offloading: e.target.value === '' ? '' : Number(e.target.value) }))}
              />
            </label>
            <label>
              Weight after offloading (kg)
              <input
                type="number"
                value={gradingRejectionInput.Weight_After_Offloading === '' || gradingRejectionInput.Weight_After_Offloading == null ? '' : gradingRejectionInput.Weight_After_Offloading}
                onChange={e => setGradingRejectionInput((i: any) => ({ ...i, Weight_After_Offloading: e.target.value === '' ? '' : Number(e.target.value) }))}
              />
            </label>
            <label>
              Production quantity
              <input
                type="number"
                value={gradingRejectionInput.Production_Quantity === '' || gradingRejectionInput.Production_Quantity == null ? '' : gradingRejectionInput.Production_Quantity}
                onChange={e => setGradingRejectionInput((i: any) => ({ ...i, Production_Quantity: e.target.value === '' ? '' : Number(e.target.value) }))}
              />
            </label>
            <label>
              Supplier Name
              <input
                type="text"
                value={gradingRejectionInput.Supplier_Name || ''}
                onChange={e => setGradingRejectionInput((i: any) => ({ ...i, Supplier_Name: e.target.value }))}
              />
            </label>
          </div>
          <div style={{ marginTop: 12 }}>
            <button onClick={handleGradingRejectionSave} disabled={gradingRejectionSaved}>Save Grading Rejection</button>
            <button onClick={() => setGradingRejectionInput({})} style={{ marginLeft: 8 }}>Reset</button>
            <button onClick={() => setCurrentFactory(null)} style={{ marginLeft: 8 }}>Back</button>
          </div>
        </div>
      </div>
    );
  }

  // Add these arrays for requisition dropdowns
  const requisitionProducts: string[] = dropdownOptions.products;
  const requisitionRawMaterials: string[] = dropdownOptions.rawMaterials;

  // Show Requisition to Dispatch panel if selected
  if (currentFactory === "Requisition to Dispatch") {
    // Handler for saving dispatch info per row
    function handleDispatchSave(idx: number) {
      setRequisitionList(list =>
        list.map((row, i) =>
          i === idx
            ? {
                ...row,
                dispatchQty: dispatchInputs[idx]?.dispatchQty || '',
                balanceQty:
                  row.quantity && dispatchInputs[idx]?.dispatchQty
                    ? Number(row.quantity) - Number(dispatchInputs[idx].dispatchQty)
                    : row.quantity,
                remarks: dispatchInputs[idx]?.remarks || '',
              }
            : row
        )
      );
    }

    return (
      <div className="panel">
        <h2>Requisition to Dispatch</h2>
        <div style={{ marginBottom: 24, border: '1px solid #ccc', borderRadius: 6, padding: 16, background: '#f9f9f9', width: 420 }}>
          <div style={{ display: 'grid', gap: 8, gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))' }}>
            <label>
              Request No
              <input
                type="text"
                value={requisitionForm.requestNo}
                onChange={e => setRequisitionForm(f => ({ ...f, requestNo: e.target.value }))}
              />
            </label>
            <label>
              Product Name
              <select
                value={requisitionForm.productName}
                onChange={e => setRequisitionForm(f => ({ ...f, productName: e.target.value }))}
              >
                <option value="">Select product…</option>
                {requisitionProducts.map((p: string) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </label>
            <label>
              Raw Material
              <select
                value={requisitionForm.rawMaterial}
                onChange={e => setRequisitionForm(f => ({ ...f, rawMaterial: e.target.value }))}
              >
                <option value="">Select raw material…</option>
                {requisitionRawMaterials.map((r: string) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </label>
            <label>
              Quantity
              <input
                type="number"
                value={requisitionForm.quantity}
                onChange={e => setRequisitionForm(f => ({ ...f, quantity: e.target.value }))}
              />
            </label>
          </div>
          <div style={{ marginTop: 12 }}>
            <button
              onClick={() => {
                setRequisitionSaved(true);
                // Add to requisitionList
                setRequisitionList(list => [
                  ...list,
                  {
                    requestNo: requisitionForm.requestNo,
                    productName: requisitionForm.productName,
                    rawMaterial: requisitionForm.rawMaterial,
                    quantity: requisitionForm.quantity,
                    dispatchQty: '',
                    balanceQty: requisitionForm.quantity,
                    remarks: '',
                  },
                ]);
                alert('Requisition saved (mock)');
              }}
              disabled={requisitionSaved}
            >
              {requisitionSaved ? "Saved" : "Save"}
            </button>
            <button onClick={() => setRequisitionForm({ requestNo: '', productName: '', rawMaterial: '', quantity: '' })} style={{ marginLeft: 8 }}>Reset</button>
            <button onClick={() => setCurrentFactory(null)} style={{ marginLeft: 8 }}>Back</button>
          </div>
        </div>

        {/* Table of requisitions */}
        {requisitionList.length > 0 && (
          <div style={{ marginTop: 32 }}>
            <h3>Requisition List</h3>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ borderCollapse: 'collapse', width: '100%', minWidth: 900, background: '#fff' }}>
                <thead>
                  <tr style={{ background: '#f0f0f0' }}>
                    <th style={{ border: '1px solid #ccc', padding: 6 }}>Request No</th>
                    <th style={{ border: '1px solid #ccc', padding: 6 }}>Product Name</th>
                    <th style={{ border: '1px solid #ccc', padding: 6 }}>Raw Material</th>
                    <th style={{ border: '1px solid #ccc', padding: 6 }}>Quantity</th>
                    <th style={{ border: '1px solid #ccc', padding: 6 }}>Dispatch Qty</th>
                    <th style={{ border: '1px solid #ccc', padding: 6 }}>Balance Qty</th>
                    <th style={{ border: '1px solid #ccc', padding: 6 }}>Remarks</th>
                    <th style={{ border: '1px solid #ccc', padding: 6 }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {requisitionList.map((row, idx) => (
                    <tr key={idx}>
                      <td style={{ border: '1px solid #ccc', padding: 6 }}>{row.requestNo}</td>
                      <td style={{ border: '1px solid #ccc', padding: 6 }}>{row.productName}</td>
                      <td style={{ border: '1px solid #ccc', padding: 6 }}>{row.rawMaterial}</td>
                      <td style={{ border: '1px solid #ccc', padding: 6 }}>{row.quantity}</td>
                      <td style={{ border: '1px solid #ccc', padding: 6 }}>
                        <input
                          type="number"
                          min={0}
                          max={row.quantity}
                          value={dispatchInputs[idx]?.dispatchQty ?? row.dispatchQty ?? ''}
                          onChange={e => {
                            const val = e.target.value;
                            setDispatchInputs(inputs => ({
                              ...inputs,
                              [idx]: {
                                ...inputs[idx],
                                dispatchQty: val,
                                // recalc balance
                              },
                            }));
                          }}
                          style={{ width: 80 }}
                        />
                      </td>
                      <td style={{ border: '1px solid #ccc', padding: 6 }}>
                        {(() => {
                          const dispatchQty = dispatchInputs[idx]?.dispatchQty ?? row.dispatchQty ?? '';
                          const qty = Number(row.quantity) || 0;
                          const disp = Number(dispatchQty) || 0;
                          return qty - disp;
                        })()}
                      </td>
                      <td style={{ border: '1px solid #ccc', padding: 6 }}>
                        <input
                          type="text"
                          value={dispatchInputs[idx]?.remarks ?? row.remarks ?? ''}
                          onChange={e => {
                            const val = e.target.value;
                            setDispatchInputs(inputs => ({
                              ...inputs,
                              [idx]: {
                                ...inputs[idx],
                                remarks: val,
                              },
                            }));
                          }}
                          style={{ width: 120 }}
                        />
                      </td>
                      <td style={{ border: '1px solid #ccc', padding: 6 }}>
                        <button
                          onClick={() => handleDispatchSave(idx)}
                          disabled={
                            !dispatchInputs[idx]?.dispatchQty ||
                            Number(dispatchInputs[idx]?.dispatchQty) > Number(row.quantity)
                          }
                        >
                          Save Dispatch
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="panel">
      <h2>{currentFactory}</h2>
      {/* Product dropdown for Factory 1 */}
      {currentFactory && (
        <div style={{ margin: '12px 0' }}>
          <label>
            Product:{' '}
            <select
              value={selectedProduct}
              onChange={e => {
                setSelectedProduct(e.target.value);
                setStageInputs({});
                setCurrentStageIndex(0);
              }}
            >
              <option value="">Select product…</option>
              {dropdownOptions.products.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </label>
        </div>
      )}

      {/* Show stages only after product is selected for Factory 1/2/3/4/8, or always for others */}
      {(((currentFactory === "Factory 1" && selectedProduct) ||
         (currentFactory === "Factory 2" && selectedProduct) ||
         (currentFactory === "Factory 3" && selectedProduct) ||
         (currentFactory === "Factory 4" && selectedProduct) ||
         (currentFactory === "Factory 8" && selectedProduct)) ||
         (currentFactory !== "Factory 1" && currentFactory !== "Factory 2" && currentFactory !== "Factory 3"))
         && productStages.length > 0 && (
        <div>
          <h3>Stage {currentStageIndex + 1} of {productStages.length}: {currentStage}</h3>
          <div style={{ display: 'grid', gap: 12 }}>
            <div key={currentStage} style={{ border: '1px solid #ddd', borderRadius: 6, padding: 12, background: '#fff' }}>
              <strong>{currentStage}</strong>
              <div style={{ display: 'grid', gap: 8, gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', marginTop: 8 }}>
                {/* Factory 3 first stage special fields */}
                {currentStageIndex === 0 && currentStage === 'Weigh Bridge (Grading Rejection)' ? (
                  <>
                    <label>
                      Timestamp
                      <input
                        type="datetime-local"
                        value={stageInputs[currentStage]?.Timestamp || ''}
                        onChange={e => updateStageInput(currentStage, { Timestamp: e.target.value })}
                      />
                    </label>
                    <label>
                      Received Date
                      <input
                        type="datetime-local"
                        value={stageInputs[currentStage]?.Received_Date || ''}
                        onChange={e => updateStageInput(currentStage, { Received_Date: e.target.value })}
                      />
                    </label>
                    <label>
                      Raw material 
                      <input
                        type="text"
                        value={stageInputs[currentStage]?.Raw_Material === '' || stageInputs[currentStage]?.Raw_Material == null ? '' : String(stageInputs[currentStage]?.Raw_Material)}
                        onChange={e => updateStageInput(currentStage, { Raw_Material: e.target.value })}
                      />
                    </label>
                    <label>
                      Lot Number
                      <input
                        type="text"
                        value={stageInputs[currentStage]?.Lot_Number || ''}
                        onChange={e =>
                          updateStageInput(currentStage, { Lot_Number: e.target.value })
                        }
                      />
                    </label>
                    <label>
                      Variety
                      <input
                        type="text"
                        value={stageInputs[currentStage]?.Variety || ''}
                        onChange={e =>
                          updateStageInput(currentStage, { Variety: e.target.value })
                        }
                      />
                    </label>
                    <label>
                      Weight before offloading (kg)
                      <input
                        type="number"
                        value={stageInputs[currentStage]?.Weight_Before_Offloading === '' || stageInputs[currentStage]?.Weight_Before_Offloading == null ? '' : stageInputs[currentStage]?.Weight_Before_Offloading}
                        onChange={e =>
                          updateStageInput(currentStage, { Weight_Before_Offloading: e.target.value === '' ? '' : Number(e.target.value) })
                        }
                      />
                    </label>
                    <label>
                      Weight after offloading (kg)
                      <input
                        type="number"
                        value={stageInputs[currentStage]?.Weight_After_Offloading === '' || stageInputs[currentStage]?.Weight_After_Offloading == null ? '' : stageInputs[currentStage]?.Weight_After_Offloading}
                        onChange={e =>
                          updateStageInput(currentStage, { Weight_After_Offloading: e.target.value === '' ? '' : Number(e.target.value) })
                        }
                      />
                    </label>
                    <label>
                      Production quantity
                      <input
                        type="number"
                        value={stageInputs[currentStage]?.Production_Quantity === '' || stageInputs[currentStage]?.Production_Quantity == null ? '' : stageInputs[currentStage]?.Production_Quantity}
                        onChange={e =>
                          updateStageInput(currentStage, { Production_Quantity: e.target.value === '' ? '' : Number(e.target.value) })
                        }
                      />
                    </label>
                    <label>
                      Supplier Name
                      <input
                        type="text"
                        value={stageInputs[currentStage]?.Supplier_Name || ''}
                        onChange={e =>
                          updateStageInput(currentStage, { Supplier_Name: e.target.value })
                        }
                      />
                    </label>
                  </>
                ) : (
                  // Dynamic parameters for Factory 1/2/3/4/others
                  <>
                    {stageParameters.map((param) => {
                      const inputType = getInputType(param);
                      return (
                        <label key={param} style={{ display: 'flex', flexDirection: 'column', marginBottom: 4 }}>
                          {param}
                          <input
                            type={inputType}
                            value={
                              stageInputs[currentStage]?.[param] === undefined
                                ? ''
                                : stageInputs[currentStage][param]
                            }
                            onChange={e =>
                              updateStageInput(currentStage, {
                                [param]: inputType === 'number' && e.target.value !== '' ? Number(e.target.value) : e.target.value
                              })
                            }
                            placeholder={inputType === 'number' ? "Enter number" : "Enter value"}
                            style={{ marginTop: 2 }}
                          />
                        </label>
                      );
                    })}
                  </>
                )}
              </div>
              <div style={{ marginTop: 12 }}>
                <button
                  onClick={handleStageSave}
                  disabled={!!savedStages[currentStage]}
                >
                  {savedStages[currentStage] ? "Saved" : "Save"}
                </button>
              </div>
            </div>
          </div>
          <div style={{ marginTop: 16 }}>
            <button
              onClick={() => setCurrentStageIndex(i => Math.max(0, i - 1))}
              disabled={currentStageIndex === 0}
            >
              Previous
            </button>{' '}
            <button
              onClick={() => setCurrentStageIndex(i => Math.min(productStages.length - 1, i + 1))}
              disabled={
                currentStageIndex === productStages.length - 1 ||
                !savedStages[currentStage]
              }
            >
              Next
            </button>{' '}
            {currentStageIndex === productStages.length - 1 && (
              <button onClick={handleSave} disabled={!savedStages[currentStage]}>Save</button>
            )}
            <button onClick={resetWorkflow}>Reset</button>{' '}
            <button onClick={() => setCurrentFactory(null)}>Back</button>
          </div>
        </div>
      )}
      {/* Always show Back button for all factories, even if no stages */}
      {((currentFactory !== "Grading Rejection") && (!(((currentFactory === "Factory 1" && selectedProduct) || (currentFactory === "Factory 2" && selectedProduct)) || currentFactory !== "Factory 1") || productStages.length === 0)) && (
        <div style={{ marginTop: 16 }}>
          <button onClick={() => setCurrentFactory(null)}>Back</button>
        </div>
      )}
    </div>
  );
}

export default FactorySelect;
