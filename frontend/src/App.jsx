import React, { useCallback, useState, useEffect, useRef } from 'react';
import {
  ReactFlow,
  Controls,
  Background,
  applyNodeChanges,
  applyEdgeChanges,
  addEdge,
  Handle,
  Position,
  useReactFlow,
  ReactFlowProvider,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { parseOPML, buildOPML } from './utils/opml';

// Custom Node Component
const MindmapNode = ({ id, data, selected }) => {
  const { deleteElements } = useReactFlow();

  const handleEditBlur = (e) => {
    const val = e.target.innerText;
    if (val !== data.label) {
      if (data.onSnapshot) data.onSnapshot();
      if (data.onChange) data.onChange(id, val);
    }
  };

  const handleDelete = (e) => {
    e.stopPropagation();
    if (data.onSnapshot) data.onSnapshot();
    deleteElements({ nodes: [{ id }] });
  };

  const handleAddChild = (e) => {
    e.stopPropagation();
    if (data.onAddChild) data.onAddChild(id);
  };

  const handleAddSibling = (e) => {
    e.stopPropagation();
    if (data.onAddSibling) data.onAddSibling(id);
  };

  return (
    <div className={`mindmap-node ${selected ? 'selected' : ''}`}>
      <Handle type="target" position={Position.Left} />
      <button className="node-delete-btn" onClick={handleDelete} title="Delete Node">×</button>
      <button className="node-action-btn add-child-btn" onClick={handleAddChild} title="Add Child Node">＋</button>
      {id !== 'root' && (
        <button className="node-action-btn add-sibling-btn" onClick={handleAddSibling} title="Add Parallel Node">＋</button>
      )}
      <div
        contentEditable
        suppressContentEditableWarning
        className="nodrag nopan node-text-content"
        onBlur={handleEditBlur}
        onFocus={() => { if (data.onSnapshot) data.onSnapshot(); }}
      >
        {data.label}
      </div>
      <Handle type="source" position={Position.Right} />
    </div>
  );
};

const nodeTypes = { mindmapNode: MindmapNode };

const initialNodes = [
  { id: 'root', type: 'mindmapNode', position: { x: 250, y: 250 }, data: { label: 'New Mind Map' } }
];
const initialEdges = [];

let idCounter = 1;
const getId = () => `node_${Date.now()}_${idCounter++}`;

const MindMapCanvas = () => {
  const [nodes, setNodes] = useState(initialNodes);
  const [edges, setEdges] = useState(initialEdges);
  const [files, setFiles] = useState([]);
  const [currentFile, setCurrentFile] = useState(null);
  const { screenToFlowPosition, getNodes, getEdges } = useReactFlow();

  const [past, setPast] = useState([]);
  const [future, setFuture] = useState([]);

  const takeSnapshot = useCallback(() => {
    const currentNodes = getNodes();
    const currentEdges = getEdges();
    setPast((p) => {
      if (p.length > 0) {
        const last = p[p.length - 1];
        if (last.nodes === currentNodes && last.edges === currentEdges) return p;
      }
      return [...p, { nodes: currentNodes, edges: currentEdges }];
    });
    setFuture([]);
  }, [getNodes, getEdges]);

  const undo = useCallback(() => {
    setPast((p) => {
      if (p.length === 0) return p;
      const previous = p[p.length - 1];
      setFuture((f) => [{ nodes: getNodes(), edges: getEdges() }, ...f]);
      setNodes(previous.nodes);
      setEdges(previous.edges);
      return p.slice(0, p.length - 1);
    });
  }, [getNodes, getEdges]);

  const redo = useCallback(() => {
    setFuture((f) => {
      if (f.length === 0) return f;
      const next = f[0];
      setPast((p) => [...p, { nodes: getNodes(), edges: getEdges() }]);
      setNodes(next.nodes);
      setEdges(next.edges);
      return f.slice(1);
    });
  }, [getNodes, getEdges]);

  // Load files list from backend
  const fetchFiles = async () => {
    try {
      const res = await fetch('http://localhost:8000/api/files');
      const data = await res.json();
      setFiles(data);
    } catch (e) {
      console.error("Failed to fetch files. Ensure backend is running.", e);
    }
  };

  useEffect(() => {
    fetchFiles();
  }, []);

  const onNodesChange = useCallback(
    (changes) => {
      if (changes.some(c => c.type === 'remove' || c.type === 'position' && c.dragging === false)) takeSnapshot();
      setNodes((nds) => applyNodeChanges(changes, nds));
    },
    [takeSnapshot]
  );

  const onEdgesChange = useCallback(
    (changes) => {
      if (changes.some(c => c.type === 'remove')) takeSnapshot();
      setEdges((eds) => applyEdgeChanges(changes, eds));
    },
    [takeSnapshot]
  );

  const onConnect = useCallback(
    (params) => {
      takeSnapshot();
      setEdges((eds) => addEdge({ ...params, type: 'smoothstep', animated: false }, eds));
    },
    [takeSnapshot]
  );

  const onNodeDataChange = useCallback((id, newLabel) => {
    setNodes((nds) =>
      nds.map((node) => {
        if (node.id === id) {
          return { ...node, data: { ...node.data, label: newLabel, onChange: onNodeDataChange } };
        }
        return node;
      })
    );
  }, []);

  const handleAddChild = useCallback((parentId) => {
    const node = getNodes().find(n => n.id === parentId);
    if (!node) return;
    
    takeSnapshot();
    const currentEdges = getEdges();
    const numChildren = currentEdges.filter(e => e.source === parentId).length;
    const newNodeId = getId();
    
    const newNode = {
      id: newNodeId,
      type: 'mindmapNode',
      position: { 
        x: node.position.x + 300, 
        y: node.position.y + (numChildren * 80)
      },
      data: { label: 'New Node' },
    };
    
    const newEdge = {
      id: `e_${parentId}-${newNodeId}`,
      source: parentId,
      target: newNodeId,
      type: 'smoothstep',
      animated: false,
    };
    
    setNodes((nds) => nds.concat(newNode));
    setEdges((eds) => eds.concat(newEdge));
  }, [getNodes, getEdges, takeSnapshot]);

  const handleAddSibling = useCallback((siblingId) => {
    if (siblingId === 'root') return;
    
    const node = getNodes().find(n => n.id === siblingId);
    if (!node) return;
    
    takeSnapshot();
    const currentEdges = getEdges();
    const edgeToSibling = currentEdges.find(e => e.target === siblingId);
    const parentId = edgeToSibling ? edgeToSibling.source : null;
    
    const newNodeId = getId();
    
    const newNode = {
      id: newNodeId,
      type: 'mindmapNode',
      position: { 
        x: node.position.x, 
        y: node.position.y + 80
      },
      data: { label: 'New Node' },
    };
    
    setNodes((nds) => nds.concat(newNode));
    if (parentId) {
      setEdges((eds) => eds.concat({
        id: `e_${parentId}-${newNodeId}`,
        source: parentId,
        target: newNodeId,
        type: 'smoothstep',
        animated: false,
      }));
    }
  }, [getNodes, getEdges, takeSnapshot]);

  // Ensure nodes have onChange and onAdd handlers bound
  useEffect(() => {
    setNodes((nds) => {
      let changed = false;
      const next = nds.map(node => {
        if (!node.data.onAddChild || node.data.onSnapshot !== takeSnapshot) {
          changed = true;
          return {
            ...node,
            data: { 
              ...node.data, 
              onChange: onNodeDataChange,
              onAddChild: handleAddChild,
              onAddSibling: handleAddSibling,
              onSnapshot: takeSnapshot
            }
          };
        }
        return node;
      });
      return changed ? next : nds;
    });
  }, [nodes.length, onNodeDataChange, handleAddChild, handleAddSibling, takeSnapshot]);

  const handleSave = async () => {
    const filename = currentFile || prompt("Enter filename to save (e.g., mymap.opml):");
    if (!filename) return;

    const opmlString = buildOPML(nodes, edges, filename);
    
    try {
      await fetch('http://localhost:8000/api/files', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filename, content: opmlString })
      });
      setCurrentFile(filename);
      fetchFiles();
      alert("Saved successfully!");
    } catch (e) {
      console.error(e);
      alert("Failed to save.");
    }
  };

  const handleLoad = async (filename) => {
    try {
      const res = await fetch(`http://localhost:8000/api/files/${filename}`);
      const data = await res.json();
      const { nodes: newNodes, edges: newEdges } = parseOPML(data.content);
      
      setNodes(newNodes.map(n => ({...n, data: {...n.data, onChange: onNodeDataChange}})));
      setEdges(newEdges);
      setCurrentFile(filename);
    } catch (e) {
      console.error(e);
      alert("Failed to load file.");
    }
  };

  const handleNew = () => {
    setNodes([{ id: 'root', type: 'mindmapNode', position: { x: 250, y: 250 }, data: { label: 'New Mind Map', onChange: onNodeDataChange } }]);
    setEdges([]);
    setCurrentFile(null);
  };

  return (
    <div className="app-container">
      <div className="sidebar glass-panel">
        <h1>Mind Map Editor</h1>
        <button className="btn btn-new-map" onClick={handleNew}>✨ New Map</button>
        <button className="btn btn-secondary" onClick={handleSave}>💾 Save (OPML)</button>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button className="btn btn-secondary" onClick={undo} disabled={past.length === 0} style={{flex: 1, opacity: past.length === 0 ? 0.5 : 1}}>↩ Undo</button>
          <button className="btn btn-secondary" onClick={redo} disabled={future.length === 0} style={{flex: 1, opacity: future.length === 0 ? 0.5 : 1}}>↪ Redo</button>
        </div>
        
        <div className="file-list">
          {files.map(f => (
            <div 
              key={f} 
              className={`file-item ${currentFile === f ? 'active' : ''}`}
              onClick={() => handleLoad(f)}
            >
              📄 {f}
            </div>
          ))}
          {files.length === 0 && <div style={{opacity: 0.5, fontSize: 12}}>No files saved yet.</div>}
        </div>
        
        <div style={{fontSize: 12, opacity: 0.7, marginTop: 'auto'}}>
          <b>Tips:</b>
          <ul style={{paddingLeft: 16, marginTop: 8}}>
            <li>Drag node handles to connect</li>
            <li>Click "x" on node to delete</li>
          </ul>
        </div>
      </div>
      
      <div className="canvas-container">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onNodeDragStart={takeSnapshot}
          nodeTypes={nodeTypes}
          fitView
          defaultEdgeOptions={{ type: 'smoothstep', animated: false }}
        >
          <Background color="#555" gap={20} size={1} opacity={0.3} />
          <Controls />
        </ReactFlow>
      </div>
    </div>
  );
};

export default function App() {
  return (
    <ReactFlowProvider>
      <MindMapCanvas />
    </ReactFlowProvider>
  );
}
