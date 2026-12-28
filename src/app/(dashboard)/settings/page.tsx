'use client';
import Dropzone from '@/components/Dropzone';
import AppButton from '@/components/common/AppButton';
import { TextAreaInput, TextInput } from '@/components/Inputs';
import { useAuth } from '@/contexts/AuthContext';
import { useSession } from '@/auth/client';
import { useEffect, useMemo, useState } from 'react';
import { patchMe } from '../../api/attendee';
import { fileUpload } from '../../api/application';
// this lazy but let's use the same type
import { AttendeeData } from '../../page';
import { toast } from 'sonner';

// Matches Attendee.bio's max_length on the backend.
const BIO_MAX_LENGTH = 1000;

/** Shows the photo that will be saved: the newly chosen file, else the current one. */
function PhotoPreview({
  file,
  currentUrl,
  initials,
}: {
  file: File | undefined;
  currentUrl: string | undefined;
  initials: string;
}) {
  const fileUrl = useMemo(() => (file ? URL.createObjectURL(file) : undefined), [file]);
  useEffect(() => () => {
    if (fileUrl) URL.revokeObjectURL(fileUrl);
  }, [fileUrl]);

  const src = fileUrl ?? currentUrl;
  return src ? (
    <img
      src={src}
      alt="Profile picture preview"
      className="object-cover object-center w-28 h-28 rounded-full shadow-sm"
    />
  ) : (
    <div className="flex items-center justify-center text-2xl text-gray-600 bg-gray-200 rounded-full w-28 h-28">
      {initials}
    </div>
  );
}

export default function Settings() {
  const { data: session } = useSession();
  const { user } = useAuth();

  const [acceptedFiles, setAcceptedFiles] = useState<File[]>([]);
  const [rejectedFiles, setRejectedFiles] = useState<File[]>([]);
  const [firstName, setFirstName] = useState(user?.first_name);
  const [lastName, setLastName] = useState(user?.last_name);
  const [bio, setBio] = useState<string | undefined>(user?.bio);
  const [isUploading, setIsUploading] = useState(false);

  // /me usually loads after first render; fill the fields once it arrives
  // (without clobbering anything the user already typed).
  useEffect(() => {
    if (!user) return;
    setFirstName((current) => current ?? user.first_name);
    setLastName((current) => current ?? user.last_name);
    setBio((current) => current ?? user.bio ?? '');
  }, [user]);

  const newPhoto = acceptedFiles[0];
  const initials = `${firstName?.charAt(0) ?? ''}${lastName?.charAt(0) ?? ''}`.toUpperCase();

  const handleSubmit = async () => {
    if (isUploading) return;

    setIsUploading(true);
    let profileImageUpload;
    const userId = user?.id;

    if (!userId) {
      toast.error('User ID not found. Please try again.');
      setIsUploading(false);
      return;
    }

    // Never blank out a name because the form submitted before /me loaded.
    if (!firstName?.trim() || !lastName?.trim()) {
      toast.error('Please enter your first and last name.');
      setIsUploading(false);
      return;
    }

    if (session && userId) {
      const data: AttendeeData = {
        id: userId,
        first_name: firstName,
        last_name: lastName,
        initial_setup: false,
        ...(bio !== undefined ? { bio: bio.trim() } : {})
      };

      if (newPhoto) {
        try {
          profileImageUpload = await fileUpload(session.access_token, newPhoto);
          data.profile_image = profileImageUpload.id;
        } catch (error) {
          console.error('Error in file upload:', error);
          toast.error('Couldn’t upload your photo. Please try again.');
          setIsUploading(false);
          return;
        }
      }

      try {
        await patchMe(session.access_token, data);
        window.location.reload();
      } catch (error) {
        console.error('Error updating attendee:', error);
        toast.error('Couldn’t save your profile. Please try again.');
        setIsUploading(false);
      }
    }
  };

  return (
    <div className="flex flex-col max-w-[600px] gap-4 pb-10">
      <div>
        <label htmlFor="first_name" className="text-sm font-medium">
          First Name
        </label>
        <TextInput
          name="first_name"
          id="first_name"
          placeholder="First name"
          value={firstName ?? ''}
          onChange={(e) => setFirstName(e.target.value)}
          wrapperClassName="relative w-full"
        />
      </div>
      <div>
        <label htmlFor="last_name" className="text-sm font-medium">
          Last Name
        </label>
        <TextInput
          name="last_name"
          id="last_name"
          placeholder="Last name"
          value={lastName ?? ''}
          onChange={(e) => setLastName(e.target.value)}
          wrapperClassName="relative w-full"
        />
      </div>

      <div>
        <label htmlFor="bio" className="text-sm font-medium">
          Bio
        </label>
        <TextAreaInput
          name="bio"
          id="bio"
          rows={4}
          maxLength={BIO_MAX_LENGTH}
          placeholder="What do you build? What are you hoping to work on?"
          value={bio ?? ''}
          onChange={(e) => setBio(e.target.value)}
          wrapperClassName="relative"
        />
        <div className="flex justify-between gap-3 text-xs text-gray-500">
          <span>
            Shown on your team-formation card if you choose to share it there. You can also
            change it for just this event from the card.
          </span>
          <span className="shrink-0">
            {(bio ?? '').length}/{BIO_MAX_LENGTH}
          </span>
        </div>
      </div>

      <div>
        <span className="text-sm font-medium">Profile picture</span>
        <div className="flex flex-col items-center gap-4 mt-2 sm:flex-row sm:items-center">
          <div className="flex flex-col items-center gap-1 shrink-0">
            <PhotoPreview
              file={newPhoto}
              currentUrl={user?.profile_image?.file}
              initials={initials}
            />
            {newPhoto ? (
              <>
                <span className="text-xs text-gray-500">New photo, not saved yet</span>
                <button
                  type="button"
                  className="text-xs text-themePrimary hover:text-themePrimaryHover hover:underline"
                  onClick={() => {
                    setAcceptedFiles([]);
                    setRejectedFiles([]);
                  }}
                >
                  Keep current photo
                </button>
              </>
            ) : (
              <span className="text-xs text-gray-500">
                {user?.profile_image ? 'Current photo' : 'No photo yet'}
              </span>
            )}
          </div>
          <div className="flex-1 w-full min-w-0">
            <Dropzone
              acceptedFiles={acceptedFiles}
              setAcceptedFiles={setAcceptedFiles}
              rejectedFiles={rejectedFiles}
              setRejectedFiles={setRejectedFiles}
            />
          </div>
        </div>
      </div>

      <AppButton
        size="small"
        onClick={handleSubmit}
        disabled={isUploading}
        className="self-start"
      >
        {isUploading ? 'Saving…' : 'Save'}
      </AppButton>
    </div>
  );
}
