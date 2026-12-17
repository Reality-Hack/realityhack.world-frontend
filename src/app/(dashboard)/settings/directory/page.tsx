import DirectoryProfileEditor from '@/components/team-formation/directory/DirectoryProfileEditor';

export default function DirectorySettings() {
  return (
    <div className="flex flex-col max-w-3xl gap-4 pb-10">
      <p className="text-sm text-gray-600">
        Control how other people at the event can find you and what they see when they do. This
        is the same card as Team Formation &rsaquo; My Card.
      </p>
      {/* The layout already shows the "make a choice" prompt at the top of the page. */}
      <DirectoryProfileEditor showChoicePrompt={false} />
    </div>
  );
}
