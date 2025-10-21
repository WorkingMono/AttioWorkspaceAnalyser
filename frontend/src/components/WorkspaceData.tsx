import { useState } from 'react';
import { WorkspaceData as WorkspaceDataType } from '../types';

interface WorkspaceDataProps {
  data: WorkspaceDataType;
}

export function WorkspaceData({ data }: WorkspaceDataProps) {
  const [activeTab, setActiveTab] = useState<'objects' | 'lists' | 'attributes'>('objects');

  return (
    <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
      <h2 className="text-2xl font-bold text-gray-900 mb-4">Workspace Inventory</h2>

      <div className="flex gap-2 mb-6 border-b border-gray-200">
        <TabButton
          active={activeTab === 'objects'}
          onClick={() => setActiveTab('objects')}
          count={data.objects.length}
        >
          Objects
        </TabButton>
        <TabButton
          active={activeTab === 'lists'}
          onClick={() => setActiveTab('lists')}
          count={data.lists.length}
        >
          Lists
        </TabButton>
        <TabButton
          active={activeTab === 'attributes'}
          onClick={() => setActiveTab('attributes')}
          count={Object.values(data.attributes).reduce((sum, attrs) => sum + attrs.length, 0)}
        >
          Attributes
        </TabButton>
      </div>

      {activeTab === 'objects' && (
        <div className="space-y-3">
          {data.objects.map((obj) => (
            <div key={obj.id.object_id} className="p-4 border border-gray-200 rounded-lg">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-semibold text-gray-900">{obj.singular_noun}</h3>
                  <p className="text-sm text-gray-600">API Slug: {obj.api_slug}</p>
                </div>
                <div className="text-right text-sm text-gray-500">
                  <p>Created: {new Date(obj.created_at).toLocaleDateString()}</p>
                  {obj.updated_at && (
                    <p>Updated: {new Date(obj.updated_at).toLocaleDateString()}</p>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'lists' && (
        <div className="space-y-3">
          {data.lists.map((list) => (
            <div key={list.id.list_id} className="p-4 border border-gray-200 rounded-lg">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-semibold text-gray-900">{list.name}</h3>
                  <p className="text-sm text-gray-600">Object: {list.parent_object}</p>
                  <p className="text-sm text-gray-600">API Slug: {list.api_slug}</p>
                </div>
                <div className="text-right text-sm text-gray-500">
                  <p>Created: {new Date(list.created_at).toLocaleDateString()}</p>
                  {list.workspace_member_access?.last_accessed_at && (
                    <p className="text-green-600">
                      Last Accessed:{' '}
                      {new Date(list.workspace_member_access.last_accessed_at).toLocaleDateString()}
                    </p>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'attributes' && (
        <div className="space-y-6">
          {Object.entries(data.attributes).map(([objectSlug, attrs]) => (
            <div key={objectSlug}>
              <h3 className="font-semibold text-gray-900 mb-3 text-lg">
                {objectSlug} ({attrs.length} attributes)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {attrs.map((attr) => (
                  <div key={attr.id.attribute_id} className="p-3 border border-gray-200 rounded">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h4 className="font-medium text-gray-900">{attr.title}</h4>
                        <p className="text-xs text-gray-600">Type: {attr.attribute_type}</p>
                      </div>
                      <div className="flex gap-1">
                        {attr.is_system_attribute && (
                          <span className="px-2 py-0.5 bg-blue-100 text-blue-800 text-xs rounded">
                            System
                          </span>
                        )}
                        {attr.is_required && (
                          <span className="px-2 py-0.5 bg-red-100 text-red-800 text-xs rounded">
                            Required
                          </span>
                        )}
                        {attr.is_unique && (
                          <span className="px-2 py-0.5 bg-purple-100 text-purple-800 text-xs rounded">
                            Unique
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

interface TabButtonProps {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  count: number;
}

function TabButton({ active, onClick, children, count }: TabButtonProps) {
  return (
    <button
      onClick={onClick}
      className={`px-4 py-2 font-medium transition border-b-2 ${
        active
          ? 'border-attio-purple text-attio-purple'
          : 'border-transparent text-gray-600 hover:text-gray-900'
      }`}
    >
      {children} <span className="text-sm opacity-70">({count})</span>
    </button>
  );
}
