import { useTeamsList, TeamsListQueryResult, useEventsGetActiveRetrieve } from '@/types/endpoints';
import Table from '@/components/Table';
import { ColumnDef, createColumnHelper } from '@tanstack/react-table';
import { formatDateTime } from '@/app/utils/dateUtils';
import { useSession } from '@/auth/client';
import { useAppNavigate } from '@/routing';
import { useEffect, useMemo, useState } from 'react';
import type { TeamProject } from '@/types/models';
import LinearProgressWithLabel from '@/components/common/AppLinearProgress';

type MappedTeam = Omit<TeamsListQueryResult[number], 'number'> & {
  number: number | string;
  preparedness_level: number;
  missing_census_table: boolean;
};

export default function TeamTable() {
  const router = useAppNavigate();
  const { data: session } = useSession();
  const isAdmin = session && session.roles?.includes('admin');
  const [mappedTeams, setMappedTeams] = useState<MappedTeam[]>([]);
  const [isMappingTeams, setIsMappingTeams] = useState(true);

  const {
    data: teams = [],
    error,
    isLoading: loading
  } = useTeamsList({}, {
    swr: {
      enabled: !!(session?.access_token && isAdmin)
    }
  });

  const { data: activeEvent } = useEventsGetActiveRetrieve();
  const requireTableForCensus = activeEvent?.require_table_for_census ?? false;

  const teamCensusPreparednessLevel: Record<string, number> = useMemo(() => {
    return teams.reduce((acc, team) => {
      // 'census_location_override', 'census_taker_name', 'team_primary_contact'
      let projectCompletion = 0;
      if (team.project) {
        const projectFields = ['name', 'description', 'repository_location', 'submission_location'];
        projectCompletion = projectFields.filter(
          field => team.project[field as keyof TeamProject] !== null && team.project[field as keyof TeamProject] !== undefined && team.project[field as keyof TeamProject] !== ''
        ).length;
      }
      // The table only counts toward census when the event requires it, and never for Community Hack.
      const countsTable = requireTableForCensus && !team.community_hack;
      const tableClaim = countsTable && team.table ? 1 : 0;
      const totalItems = countsTable ? 5 : 4;
      return { ...acc, [team.id as string]: Math.round((projectCompletion + tableClaim) / totalItems * 100) };
    }, {});
  }, [teams, requireTableForCensus]);

  useEffect(() => {
    if (teams.length === 0) {
      setIsMappingTeams(false);
      return;
    }
    setIsMappingTeams(true);
    const mapped = teams.map(team => ({
      ...team,
      preparedness_level: teamCensusPreparednessLevel[team.id as string],
      missing_census_table: requireTableForCensus && !team.community_hack && !team.table,
      number: team.number ?? '—'
    }));
    setMappedTeams(mapped);
    setIsMappingTeams(false);
  }, [teams, teamCensusPreparednessLevel, requireTableForCensus]);

  const columnHelper = createColumnHelper<MappedTeam>();
  const columns = useMemo<ColumnDef<MappedTeam, any>[]>(
    () => [
      columnHelper.accessor('number', {
        header: () => 'Team #',
        cell: info => info.getValue()
      }),
      columnHelper.accessor('name', {
        header: () => 'Name',
        cell: info => info.getValue()
      }),
      columnHelper.accessor('attendees', {
        header: () => '# of Members',
        cell: info => info.getValue().length
      }),
      columnHelper.accessor('startup_hack', {
        header: () => 'Founders Lab',
        cell: info => info.getValue() ? 'Yes' : 'No'
      }),
      columnHelper.accessor('community_hack', {
        header: () => 'Community Hack',
        cell: info => info.getValue() ? 'Yes' : 'No'
      }),
      columnHelper.accessor('hardware_hack', {
        header: () => 'Hardware Hack',
        cell: info => info.getValue() ? 'Yes' : 'No'
      }),
      columnHelper.accessor('preparedness_level', {
        header: () => 'CensusPreparedness',
        cell: info => (
          <div className="flex flex-col gap-1">
            <LinearProgressWithLabel progress={info.getValue()} />
            {info.row.original.missing_census_table && (
              <span className="text-xs text-amber-600">No table</span>
            )}
          </div>
        )
      }),
      columnHelper.accessor('created_at', {
        header: () => 'Created On',
        cell: info => formatDateTime(info.getValue())
      }),
      columnHelper.accessor('updated_at', {
        header: () => 'Updated On',
        cell: info => formatDateTime(info.getValue())
      })
    ],
    [columnHelper]
  );

  return (
    <>
      <div className="z-50 p-4 overflow-y-scroll bg-[#FCFCFC] border-gray-300 rounded-2xl">
        <div className="max-h-[calc(100vh-200px)] overflow-y-scroll z-50 rounded-l border border-[#EEEEEE]">
          <Table
            data={mappedTeams}
            columns={columns}
            search={true}
            loading={loading || isMappingTeams}
            pagination={true}
            onRowClick={row => {
              router.push(`/admin/teams/${row.original.id}`);
            }}
          />
        </div>
      </div>
    </>
  );
}
