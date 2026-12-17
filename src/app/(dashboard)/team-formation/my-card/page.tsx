import DirectoryProfileEditor from '@/components/team-formation/directory/DirectoryProfileEditor';

export default function MyCard() {
  return (
    <div className="flex flex-col max-w-3xl gap-4 pb-10">
      <div>
        <h2 className="text-2xl">My Card</h2>
        <p className="text-sm text-gray-600">
          Choose whether teams can find you in the directory and what they see. You can also
          change this in Settings.
        </p>
      </div>
      <DirectoryProfileEditor />
    </div>
  );
}
