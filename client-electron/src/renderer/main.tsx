import React from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider, useRouteError, Navigate } from 'react-router-dom';
import App from './App';
import Login from './routes/Login';
import FactorySelect from './routes/FactorySelect';
import BatchCreate from './routes/BatchCreate';
import BatchView from './routes/BatchView';
import Audit from './routes/Audit';
import './styles.css';

class RouteBoundary extends React.Component<{ name: string; children: React.ReactNode }, { error?: any }> {
  state = { error: undefined as any };
  static getDerivedStateFromError(error: any) {
    return { error };
  }
  componentDidCatch(error: any, info: any) {
    console.error(`Render error in route "${this.props.name}"`, error, info);
  }
  render() {
    if (this.state.error) {
      const e = this.state.error;
      return (
        <div style={{ padding: 16, fontFamily: 'sans-serif' }}>
          <h2>Render error in: {this.props.name}</h2>
          <p>{String(e?.message || e)}</p>
          <pre style={{ whiteSpace: 'pre-wrap' }}>{e?.stack || ''}</pre>
          <p>Tip: A component likely returned a DOM node (HTMLElement). Return JSX instead, or use a ref/createPortal.</p>
        </div>
      );
    }
    return this.props.children;
  }
}

function RootErrorBoundary() {
	// Show detailed info to find which component renders a DOM node
	const err = useRouteError() as any;
	console.error('Route render error:', err);
	return (
		<div style={{ padding: 16, fontFamily: 'sans-serif' }}>
			<h2>Render error</h2>
			<p>{String(err?.message || err)}</p>
			<pre style={{ whiteSpace: 'pre-wrap' }}>{err?.stack || ''}</pre>
			<p>Tip: A component likely returned a DOM node (e.g., document.createElement or ref.current). Return JSX instead.</p>
		</div>
	);
}

const wrap = (name: string, node: React.ReactNode) => 
  <RouteBoundary name={name}>{node}</RouteBoundary>;

const router = createBrowserRouter([
  {
    path: '/login',
    element: wrap('Login', <Login />),
    errorElement: <RootErrorBoundary />,
  },
  {
    path: '/',
    element: wrap('App', <App />),
    errorElement: <RootErrorBoundary />,
    children: [
      {
        index: true,
        // Go directly to factories, no auth check.
        element: <Navigate to="/factories" replace />,
      },
    ],
  },
  // Make these top-level routes for more reliable navigation
  {
    path: '/factories',
    element: wrap('FactorySelect', <FactorySelect />),
    errorElement: <RootErrorBoundary />,
  },
  {
    path: '/batches/new',
    element: wrap('BatchCreate', <BatchCreate />),
    errorElement: <RootErrorBoundary />,
  },
  {
    path: '/batch/:id',
    element: wrap('BatchView', <BatchView />),
    errorElement: <RootErrorBoundary />,
  },
  {
    path: '/audit/:batchId',
    element: wrap('Audit', <Audit />),
    errorElement: <RootErrorBoundary />,
  },
]);

const el = document.getElementById('root')!;
createRoot(el).render(
  <React.StrictMode>
    <RouterProvider router={router} />
  </React.StrictMode>
);
