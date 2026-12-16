"use client";

import { useState } from 'react';
import { useAdminNav } from './AdminApp';
import DataAudit from './DataAudit';
import LocationRename from './LocationRename';
import MetadataFill from './MetadataFill';
import OrphanScan from './OrphanScan';
import PlacesEditor from './PlacesEditor';

/**
 * 평소엔 쓰지 않는 정리·보정 도구를 한곳에 모은다. 새로 올리는 사진은 저장할 때
 * 촬영 정보·연도·좌표가 채워지고 위치 정보가 지워지므로, 여기 것들은 옛 데이터용이다.
 */
export default function ToolsTab({ active }: { active: boolean }) {
  const { params } = useAdminNav();
  const renameFrom = params.get('rename') ?? '';
  const renameTo = params.get('to') ?? '';
  const [placesKey, setPlacesKey] = useState(0);
  const [auditKey, setAuditKey] = useState(0);

  return (
    <div className="space-y-6">
      <DataAudit key={auditKey} active={active} />
      <LocationRename
        key={`${renameFrom}|${renameTo}`}
        initialFrom={renameFrom}
        initialTo={renameTo}
        onRenamed={() => setAuditKey(k => k + 1)}
      />
      <MetadataFill onPlacesAdded={() => setPlacesKey(k => k + 1)} />
      <PlacesEditor reloadKey={placesKey} />
      <OrphanScan />
    </div>
  );
}
