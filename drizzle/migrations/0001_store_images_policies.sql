create policy "Admins can view store images" on storage.objects
  for select to authenticated using (bucket_id = 'store-images' and public.has_role(auth.uid(), 'admin'));
create policy "Admins can upload store images" on storage.objects
  for insert to authenticated with check (bucket_id = 'store-images' and public.has_role(auth.uid(), 'admin'));
create policy "Admins can update store images" on storage.objects
  for update to authenticated using (bucket_id = 'store-images' and public.has_role(auth.uid(), 'admin'));
create policy "Admins can delete store images" on storage.objects
  for delete to authenticated using (bucket_id = 'store-images' and public.has_role(auth.uid(), 'admin'));