import { useApp } from "../context/AppContext";
import { PageHeader, Button, Card, CardContent, Badge } from "../components/ui";
import { ClockIcon, CheckCircleIcon, XCircleIcon } from "@heroicons/react/24/outline";

export default function AttendancePage() {
  const { state, approveAttendance } = useApp();
  const { attendance, currentUser } = state;

  const handleApprove = async (id: string) => {
    if (confirm("هل أنت متأكد من تأكيد مصداقية سجل الحضور هذا؟")) {
      await approveAttendance(id);
    }
  };

  const sortedAttendance = [...attendance].sort(
    (a, b) => new Date(b.loginTime).getTime() - new Date(a.loginTime).getTime()
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="الحضور والانصراف"
        description="متابعة أوقات حضور الموظفين وتأكيد مصداقيتها"
      />

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-right">
              <thead className="bg-slate-800 border-b border-slate-700">
                <tr>
                  <th className="p-4 text-slate-400 font-semibold">الموظف</th>
                  <th className="p-4 text-slate-400 font-semibold">التاريخ</th>
                  <th className="p-4 text-slate-400 font-semibold">وقت الحضور</th>
                  <th className="p-4 text-slate-400 font-semibold">وقت الانصراف</th>
                  <th className="p-4 text-slate-400 font-semibold">الحالة</th>
                  <th className="p-4 text-slate-400 font-semibold">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/50">
                {sortedAttendance.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-slate-500">
                      لا يوجد سجلات حضور حتى الآن
                    </td>
                  </tr>
                ) : (
                  sortedAttendance.map((record) => (
                    <tr key={record.id} className="hover:bg-slate-800/50 transition">
                      <td className="p-4 font-medium text-white">
                        {record.userName}
                      </td>
                      <td className="p-4 text-slate-300">
                        {record.date}
                      </td>
                      <td className="p-4 text-emerald-400">
                        {new Date(record.loginTime).toLocaleTimeString()}
                      </td>
                      <td className="p-4 text-rose-400">
                        {record.logoutTime ? new Date(record.logoutTime).toLocaleTimeString() : '---'}
                      </td>
                      <td className="p-4">
                        {record.status === 'approved' ? (
                          <Badge variant="success" className="flex w-fit items-center gap-1">
                            <CheckCircleIcon className="w-4 h-4" />
                            مؤكد ({record.approvedBy})
                          </Badge>
                        ) : (
                          <Badge variant="warning" className="flex w-fit items-center gap-1">
                            <ClockIcon className="w-4 h-4" />
                            معلق
                          </Badge>
                        )}
                      </td>
                      <td className="p-4">
                        {record.status === 'pending' && currentUser?.role === 'admin' && (
                          <Button 
                            variant="primary" 
                            size="sm" 
                            onClick={() => handleApprove(record.id)}
                            className="bg-emerald-600 hover:bg-emerald-500 text-white"
                          >
                            تأكيد الحضور
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
