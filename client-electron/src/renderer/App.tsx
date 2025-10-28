import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Outlet, Routes, Route, Navigate, useNavigate, Link } from 'react-router-dom';
import TopBar from './components/TopBar';
import BottomBar from './components/BottomBar';
import ConfigDialog from './components/ConfigDialog';
import { postFactoryRecord, postWeighBridge } from './services/api';
import Login from './routes/Login';
// import ProductsPage from './pages/ProductsPage';
// import StagesPage from './pages/StagesPage';

// Polyfill window.api for dev without preload
declare global {
	interface Window {
		api?: {
			getConfig: () => Promise<any>;
			setConfig: (cfg: any) => Promise<void>;
			onConfigChanged?: (cb: (cfg: any) => void) => () => void;
		};
	}
}
function ensureWindowApi() {
	if (!window.api) {
		window.api = {
			async getConfig() {
				const raw = localStorage.getItem('factorytrack_config');
				return raw ? JSON.parse(raw) : null;
			},
			async setConfig(cfg: any) {
				localStorage.setItem('factorytrack_config', JSON.stringify(cfg ?? {}));
			},
			onConfigChanged: () => () => {},
		};
	}
}

type StageInput = {
	start?: string;
	end?: string;
	temp?: number | '';
	final_yield?: number | '';
	note?: string;
};
type StageInputs = Record<string, StageInput>;

// Common first-stage (Weigh Bridge / Grading Rejection) payload
type WeighBridge = {
	timestamp: string;
	receivedDate: string;
	productName: string;
	rawMaterial: string;
	lotNumber: string;
	variety: string;
	weightBeforeOff: number | '';
	weightAfterOff: number | '';
	productionQty: number | '';
	supplierName: string;
};

function BottomBarHost() {
	const mountRef = useRef<HTMLDivElement | null>(null);
	useEffect(() => {
		let node: HTMLDivElement | null = null;
		try {
			node = BottomBar();
			if (mountRef.current && node) mountRef.current.appendChild(node);
		} catch {
			// ignore
		}
		return () => {
			if (node && node.parentElement) node.parentElement.removeChild(node);
		};
	}, []);
	return <div ref={mountRef} />;
}

const isAuthed = () => !!localStorage.getItem('token');

function ProtectedRoute({ children }: { children: JSX.Element }) {
	return isAuthed() ? children : <Navigate to="/login" replace />;
}

const orange = '#ff9800'; // Use the same orange as in styles.css
const blue = '#0044cc';

export default function App() {
	ensureWindowApi();

	const navigate = useNavigate();
	const [showCfg, setShowCfg] = useState(false);

	// Factories list
	const [factories, setFactories] = useState<string[]>([]);
	const [loading, setLoading] = useState(false);
	const [err, setErr] = useState<string | null>(null);

	// Selection and workflow
	const [currentFactory, setCurrentFactory] = useState<string | null>(null);
	const [selectedProduct, setSelectedProduct] = useState<string>('');
	const [stageInputs, setStageInputs] = useState<StageInputs>({});

	// NEW: Weigh Bridge + link id for later stages
	const [weighBridge, setWeighBridge] = useState<WeighBridge>({
		timestamp: new Date().toISOString().slice(0, 16),
		receivedDate: new Date().toISOString().slice(0, 10),
		productName: '',
		rawMaterial: '',
		lotNumber: '',
		variety: '',
		weightBeforeOff: '',
		weightAfterOff: '',
		productionQty: '',
		supplierName: '',
	});
	const [gradingRejectionId, setGradingRejectionId] = useState<string | null>(null);
	const [savingWB, setSavingWB] = useState(false);

	// Products map for Factory 3 (extendable for other factories)
	const productsForFactory3 = useMemo(
		() => ({
			'Garden Peas':
				'Deppoding_Inspection_Weighing_Washing_Blanching_Cooling_Store in crates_Blast freezing_Bagging & Weighing_Sorting & Packing_Storage',
			'French Beans':
				'Snipping_Inspection_Weighing_Washing_Blanching_Cooling_Store in crates_Blast freezing_Bagging & Weighing_Sorting & Packing_Storage',
			'Sweet Corn':
				'Dehusking_1st Blanching_Decobing_Washing_2nd Blanching_Cooling_Store in crates_Blast freezing_Bagging & Weighing_Sorting & Packing_Storage',
			'Carrot':
				'Peeling & Washing_Inspection_Washing_Dicing_Blanching_Cooling_Store in crates_Weighing_Blast freezing_Bagging & Weighing_Sorting & Packing_Storage',
			'Chips':
				'Peeling_1st washing_Inspection_2nd washing_Dicing_1st Blanching_2nd Blanching_Sliver remover_Small pieces remover/ Draining_Fryer_Cooling_Iqf_Bagging & Weighing_Sorting & Packing_Storage',
			'Potatoes':
				'Peeling_1st washing_Inspection_2nd washing_Dicing_1st Blanching_2nd Blanching_Sliver remover_Small pieces remover/ Draining_Fryer_Cooling_Iqf_Bagging & Weighing_Sorting & Packing_Storage',
			'Potato Cubes':
				'Peeling & Washing_Inspection_Washing_Dicing_Blanching_Cooling_Store in crates_Weighing_Blast freezing_Bagging & Weighing_Sorting & Packing_Storage',
			'Cauliflower':
				'Inspection_weighing_Washing_Blanching_Cooling_Store in crates_Blast freezing_Bagging & Weighing_Sorting & packing_Storage',
			'Okra':
				'Inspection_Weighing_Washing_Blanching_Cooling_Store in crates_Blast freezing_Bagging & Weighing_Sorting & Packing_Storage',
		}),
		[]
	);
	const productNamesF3 = useMemo(() => Object.keys(productsForFactory3), [productsForFactory3]);

	// CORS-safe JSON fetch: prefer Electron main proxy, fallback to browser with no-cors probe
	async function httpJson(url: string, init: { method?: string; headers?: any; body?: any; timeoutMs?: number } = {}) {
		const w = window as any;
		try {
			if (w.electronAPI?.request) {
				const res = await w.electronAPI.request({
					url,
					method: init.method || 'GET',
					headers: init.headers,
					body: init.body,
					timeoutMs: init.timeoutMs ?? 5000,
					insecure: true,
				});
				if (!res.ok) return { ok: false, status: res.status, data: null };
				try { return { ok: true, status: res.status, data: JSON.parse(res.text || 'null') }; }
				catch { return { ok: true, status: res.status, data: null }; }
			}
		} catch { /* fall through */ }
		const method = (init.method || 'GET').toUpperCase();
		try {
			const r = await fetch(url, { method, headers: init.headers, body: init.body ? JSON.stringify(init.body) : undefined });
			if (r.type === 'opaque') return { ok: true, status: 0, data: null };
			const text = await r.text();
			let data: any = null; try { data = JSON.parse(text); } catch {}
			return { ok: r.ok, status: r.status, data };
		} catch {
			if (method === 'GET') {
				try {
					const r2 = await fetch(url, { method, mode: 'no-cors' });
					return { ok: true, status: 0, data: null };
				} catch { return { ok: false, status: 0, data: null }; }
			}
			return { ok: false, status: 0, data: null };
		}
	}

	// Load factories from API (fallback to defaults)
	useEffect(() => {
		let mounted = true;
		(async () => {
			setLoading(true);
			setErr(null);
			try {
				const cfg = (await window.api!.getConfig()) ?? {};
				const apiUrl = cfg?.apiUrl || cfg?.internalApiUrl || 'http://localhost:5000';
				const urlCandidates = [`${apiUrl}/api/factories`, `${apiUrl}/factories`];
				let list: string[] | null = null;
				for (const u of urlCandidates) {
					const res = await httpJson(u, { method: 'GET', headers: { accept: 'application/json' } });
					if (res.ok && res.data) {
						const data = res.data as any;
						if (Array.isArray(data)) {
							if (typeof data[0] === 'string') list = data as string[];
							else if (typeof data[0] === 'object' && data[0]) list = (data as any[]).map((x) => x.name ?? x.title ?? String(x.id ?? 'Factory'));
						}
					}
					if (list) break;
				}
				if (!list) {
					list = ['factory 1','factory 2','factory 3','factory 4','factory 5','factory 6'];
				}
				if (mounted) setFactories(list);
			} catch (e: any) {
				if (mounted) setErr(e?.message || 'Failed loading factories');
			} finally {
				if (mounted) setLoading(false);
			}
		})();
		return () => { mounted = false; };
	}, []);

	// UI helpers
	function resetWorkflow() {
		setSelectedProduct('');
		setStageInputs({});
		// Reset Weigh Bridge form and clear link id
		setWeighBridge({
			timestamp: new Date().toISOString().slice(0, 16),
			receivedDate: new Date().toISOString().slice(0, 10),
			productName: '',
			rawMaterial: '',
			lotNumber: '',
			variety: '',
			weightBeforeOff: '',
			weightAfterOff: '',
			productionQty: '',
			supplierName: '',
		});
		setGradingRejectionId(null);
	}

	function handleFactoryDoubleClick(name: string) {
		setCurrentFactory(name);
		resetWorkflow();
		// If Factory 3, prompt for product selection immediately
		if (name.toLowerCase() === 'factory 3') {
			setSelectedProduct('');
		}
		// Optional: navigate('/workflow?factory=' + encodeURIComponent(name));
	}

	// Helper: API base
	async function getApiUrl() {
		const cfg = (await window.api!.getConfig()) ?? {};
		return cfg?.apiUrl || cfg?.internalApiUrl || 'http://localhost:5000';
	}

	// Save Weigh Bridge (Grading Rejection) to dedicated table, link id
	async function saveWeighBridge() {
		if (!currentFactory) return;
		if (!weighBridge.productName || !weighBridge.rawMaterial || !weighBridge.supplierName) {
			alert('Please fill at least Product Name, Raw material, and Supplier name.');
			return;
		}
		setSavingWB(true);
		try {
			const payload = {
				...weighBridge,
				factory: currentFactory,
				weightBeforeOff: weighBridge.weightBeforeOff === '' ? null : Number(weighBridge.weightBeforeOff),
				weightAfterOff: weighBridge.weightAfterOff === '' ? null : Number(weighBridge.weightAfterOff),
				productionQty: weighBridge.productionQty === '' ? null : Number(weighBridge.productionQty),
			};

			const id = await postWeighBridge(currentFactory, payload);
			if (!id) {
				// queue locally
				const raw = localStorage.getItem('factorytrack_grading_rejections') || '[]';
				const arr = JSON.parse(raw);
				const tempId = `local-${Date.now()}`;
				arr.push({ id: tempId, ...payload });
				localStorage.setItem('factorytrack_grading_rejections', JSON.stringify(arr));
				setGradingRejectionId(tempId);
				alert('Weigh Bridge saved locally (queued). Configure API URL to sync.');
			} else {
				setGradingRejectionId(id);
				alert('Weigh Bridge saved.');
			}
		} catch (e: any) {
			alert(`Failed saving Weigh Bridge: ${e?.message || e}`);
		} finally {
			setSavingWB(false);
		}
	}

	const stages = useMemo(() => {
		if (currentFactory?.toLowerCase() === 'factory 3' && selectedProduct) {
			// Add a common stage at the beginning for all factories
			const commonStage = 'Weigh Bridge (Grading Rejection)';
			const productStages = productsForFactory3[selectedProduct as keyof typeof productsForFactory3]
				.split('_')
				.map((s) => s.trim())
				.filter(Boolean);
			return [commonStage, ...productStages];
		}
		return [];
	}, [currentFactory, selectedProduct, productsForFactory3]);

	function updateStageInput(stage: string, patch: Partial<StageInput>) {
		setStageInputs((prev) => ({
			...prev,
			[stage]: { ...(prev[stage] || {}), ...patch },
		}));
	}

	async function handleSave() {
		try {
			if (!gradingRejectionId) {
				alert('Please save Weigh Bridge (Grading Rejection) first.');
				return;
			}
			const payload = {
				factory: currentFactory,
				product: selectedProduct,
				gradingRejectionId,
				recordedAt: new Date().toISOString(),
				stages: stages.map((s) => ({ name: s, ...(stageInputs[s] || {}) })),
			};

			const ok = await postFactoryRecord(currentFactory!, payload);
			if (!ok) {
				const raw = localStorage.getItem('factorytrack_pending') || '[]';
				const arr = JSON.parse(raw);
				arr.push(payload);
				localStorage.setItem('factorytrack_pending', JSON.stringify(arr));
				alert('Saved locally (queued). Configure API URL in Config to sync.');
			} else {
				alert('Saved.');
			}
		} catch (e: any) {
			alert(`Save failed: ${e?.message || e}`);
		}
	}

	return (
		<div id="app-root" style={{ height: '100%', width: '100%', display: 'flex', flexDirection: 'column' }}>
			<header style={{
				background: orange, // Use orange for top bar
				color: '#fff',
				padding: '10px 16px',
				display: 'flex',
				alignItems: 'center',
				justifyContent: 'space-between'
			}}>
				<div>FactoryTrack</div>
				<nav style={{ display: 'flex', gap: 12 }}>
					<Link to="/factories" style={{ color: '#fff', textDecoration: 'none' }}>Factories</Link>
					<button
						style={{
							background: 'transparent',
							border: '1px solid #fff',
							color: '#fff',
							borderRadius: 4,
							padding: '2px 10px',
							cursor: 'pointer'
						}}
						onClick={() => setShowCfg(true)}
						title="Configure MSSQL server connection"
					>
						Config
					</button>
				</nav>
			</header>

			<div style={{ flex: 1, padding: 16, overflow: 'auto' }}>
				{/* If no factory selected, show factories list */}
				{!currentFactory && (
					<div>
						<h2>Factories</h2>
						{loading && <div>Loading factories…</div>}
						{err && <div style={{ color: 'red' }}>{err}</div>}
						<ul style={{ listStyle: 'none', padding: 0 }}>
							{factories.map((f) => (
								<li
									key={f}
									onDoubleClick={() => handleFactoryDoubleClick(f)}
									style={{
										padding: '10px 12px',
										marginBottom: 8,
										border: '1px solid #ccc',
										borderRadius: 6,
										cursor: 'pointer',
										background: '#fff',
									}}
									title="Double click to open"
								>
									{f}
								</li>
							))}
						</ul>

						{/* Render nested routes (e.g., Login) when needed */}
						<Outlet />
					</div>
				)}

				{/* Factory workflow (all factories, but only product list for Factory 3 for now) */}
				{currentFactory && (
					<div>
						<h2>{currentFactory}</h2>
						{/* Product dropdown (for Factory 3 only, extend as needed) */}
						{currentFactory.toLowerCase() === 'factory 3' && (
							<div style={{ margin: '12px 0' }}>
								<label>
									Product:{' '}
									<select
										value={selectedProduct}
										onChange={(e) => {
											setSelectedProduct(e.target.value);
											setStageInputs({});
											// Auto-fill Weigh Bridge product name
											setWeighBridge((w) => ({ ...w, productName: e.target.value }));
										}}
									>
										<option value="">Select product…</option>
										{productNamesF3.map((p) => (
											<option key={p} value={p}>
												{p}
											</option>
										))}
									</select>
								</label>
							</div>
						)}

						{/* Show Weigh Bridge form for ALL factories */}
						<>
							<h3>Weigh Bridge (Grading Rejection)</h3>
							<div style={{ display: 'grid', gap: 8, gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
								<label>
									Timestamp
									<input
										type="datetime-local"
										value={weighBridge.timestamp}
										onChange={(e) => setWeighBridge((w) => ({ ...w, timestamp: e.target.value }))}
									/>
								</label>
								<label>
									Received Date
									<input
										type="date"
										value={weighBridge.receivedDate}
										onChange={(e) => setWeighBridge((w) => ({ ...w, receivedDate: e.target.value }))}
									/>
								</label>
								<label>
									Product Name
									<input
										type="text"
										value={weighBridge.productName}
										onChange={(e) => setWeighBridge((w) => ({ ...w, productName: e.target.value }))}
									/>
								</label>
								<label>
									Raw material
									<input
										type="text"
										value={weighBridge.rawMaterial}
										onChange={(e) => setWeighBridge((w) => ({ ...w, rawMaterial: e.target.value }))}
									/>
								</label>
								<label>
									Lot Number
									<input
										type="text"
										value={weighBridge.lotNumber}
										onChange={(e) => setWeighBridge((w) => ({ ...w, lotNumber: e.target.value }))}
									/>
								</label>
								<label>
									Variety
									<input
										type="text"
										value={weighBridge.variety}
										onChange={(e) => setWeighBridge((w) => ({ ...w, variety: e.target.value }))}
									/>
								</label>
								<label>
									Weight before off
									<input
										type="number"
										value={weighBridge.weightBeforeOff === '' ? '' : weighBridge.weightBeforeOff}
										onChange={(e) =>
											setWeighBridge((w) => ({ ...w, weightBeforeOff: e.target.value === '' ? '' : Number(e.target.value) }))
										}
									/>
								</label>
								<label>
									Weight after offloading
									<input
										type="number"
										value={weighBridge.weightAfterOff === '' ? '' : weighBridge.weightAfterOff}
										onChange={(e) =>
											setWeighBridge((w) => ({ ...w, weightAfterOff: e.target.value === '' ? '' : Number(e.target.value) }))
										}
									/>
								</label>
								<label>
									Production qty
									<input
										type="number"
										value={weighBridge.productionQty === '' ? '' : weighBridge.productionQty}
										onChange={(e) =>
											setWeighBridge((w) => ({ ...w, productionQty: e.target.value === '' ? '' : Number(e.target.value) }))
										}
									/>
								</label>
								<label>
									Supplier name
									<input
										type="text"
										value={weighBridge.supplierName}
										onChange={(e) => setWeighBridge((w) => ({ ...w, supplierName: e.target.value }))}
									/>
								</label>
							</div>
							<div style={{ marginTop: 12 }}>
								<button onClick={saveWeighBridge} disabled={savingWB}>
									{gradingRejectionId ? 'Update Weigh Bridge' : 'Save Weigh Bridge'}
								</button>
								{gradingRejectionId && <span style={{ marginLeft: 12 }}>Saved id: {gradingRejectionId}</span>}
							</div>
						</>

						{/* Workflow UI: show after Weigh Bridge is saved */}
						{gradingRejectionId && (
							<>
								{currentFactory.toLowerCase() === 'factory 3' && selectedProduct && (
									<div>
										<h3>Stages</h3>
										<div style={{ display: 'grid', gap: 12 }}>
											{stages.map((stage, idx) => {
												const v = stageInputs[stage] || {};
												return (
													<div key={stage} style={{ border: '1px solid #ddd', borderRadius: 6, padding: 12, background: '#fff' }}>
														<strong>{stage}</strong>
														<div style={{ display: 'grid', gap: 8, gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', marginTop: 8 }}>
															{/* Example parameters for each stage */}
															{/* You can add more/different fields per stage here */}
															<label>
																Start
																<input
																	type="datetime-local"
																	value={v.start || ''}
																	onChange={(e) => updateStageInput(stage, { start: e.target.value })}
																/>
															</label>
															<label>
																End
																<input
																	type="datetime-local"
																	value={v.end || ''}
																	onChange={(e) => updateStageInput(stage, { end: e.target.value })}
																/>
															</label>
															<label>
																Temp (°C)
																<input
																	type="number"
																	value={v.temp === '' || v.temp == null ? '' : v.temp}
																	onChange={(e) => updateStageInput(stage, { temp: e.target.value === '' ? '' : Number(e.target.value) })}
																/>
															</label>
															<label>
																Final yield (kg)
																<input
																	type="number"
																	value={v.final_yield === '' || v.final_yield == null ? '' : v.final_yield}
																	onChange={(e) =>
																		updateStageInput(stage, { final_yield: e.target.value === '' ? '' : Number(e.target.value) })
																	}
																/>
															</label>
															{/* Add more per-stage parameters here as needed */}
															<label style={{ gridColumn: '1 / -1' }}>
																Operator note
																<textarea
																	value={v.note || ''}
																	onChange={(e) => updateStageInput(stage, { note: e.target.value })}
																	rows={2}
																/>
															</label>
														</div>
													</div>
												);
											})}
										</div>
										<div style={{ marginTop: 16 }}>
											<button onClick={handleSave}>Save</button>{' '}
											<button onClick={() => resetWorkflow()}>Reset</button>{' '}
											<button onClick={() => setCurrentFactory(null)}>Back</button>
										</div>
									</div>
								)}
								{currentFactory.toLowerCase() !== 'factory 3' && (
									<div>
										<p>First stage saved as Grading Rejection (Weigh Bridge). Implement product workflows for this factory similarly.</p>
										<button onClick={() => setCurrentFactory(null)}>Back</button>
									</div>
								)}
							</>
						)}
						{/* If Weigh Bridge not saved, show message for workflow */}
						{!gradingRejectionId && (
							<div style={{ color: 'red', marginTop: 8 }}>
								Please save Weigh Bridge (Grading Rejection) before proceeding to workflow.
							</div>
						)}
					</div>
				)}
			</div>

			<BottomBarHost />
			{showCfg && <ConfigDialog onClose={() => setShowCfg(false)} />}
		</div>
	);
}
